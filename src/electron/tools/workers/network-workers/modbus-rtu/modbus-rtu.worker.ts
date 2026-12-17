import { IModbusRtuBlock } from "../../../../types/blocks/network-blocks/modbus/modbus-rtu.type";
import { ENonRealtimeSettingOption } from "../../../../types/blocks/network-blocks/non-realtime-network-block.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { IExecutableWorker } from "../../../../types/workers/executable-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { ModbusRtuEvent } from "../../../../classes/events/frontend/network/modbus-rtu-event.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendModbusRtuEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/modbus-rtu-event-emmiter.tool";
import {
  EModbusRtuEventType,
  IModbusRtuEventName,
} from "../../../../types/events/frontend/network/modbus-rtu-event.type";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { TimersTool } from "../../../timers/timers.tool";
import { ModbusCommandExecutor } from "../modbus/modbus-command.executor";
import { IModbusProtocolClient } from "../modbus/modbus-protocol.client";
import { ModbusRtuClient } from "./modbus-rtu.client";

export class ModbusRtuWorker
  extends ACStatusWorker<IModbusRtuBlock>
  implements
    IBaseWorker<IModbusRtuBlock>,
    IInputWorker<EDataTypes>,
    IExecutableWorker
{
  readonly blockType = EWorkerBlockType.MODBUS_RTU;
  private client: IModbusProtocolClient | null = null;
  private stoppedByUser = false;
  private signalExecutions = 0;

  constructor(
    readonly blockConfig: IModbusRtuBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendModbusRtuEventEmmiterTool,
    readonly frontendEvents: IModbusRtuEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  initialize() {
    this.stoppedByUser = false;
    this.signalExecutions = 0;
    void this.connectClient();
  }

  stop() {
    this.stoppedByUser = true;
    this.unregisterTimer();
    if (this.status != EWorkerStatus.STOPPED) {
      void this.disconnectClient(true);
    }
  }

  continue() {
    this.stoppedByUser = false;
    void this.connectClient();
  }

  execute() {
    void this.performCommand();
  }

  input(_packageData: IInputWorkerData<EDataTypes>) {
    if (
      this.blockConfig.timeRequestSettings.timeRequestOption !==
      ENonRealtimeSettingOption.BY_SIGNAL
    ) {
      return;
    }
    const count = this.blockConfig.timeRequestSettings.countRequest;
    if (count != null && this.signalExecutions >= count) {
      return;
    }
    this.signalExecutions += 1;
    void this.performCommand();
  }

  private async connectClient() {
    this.setInitializeStatus();
    this.unregisterTimer();
    try {
      this.client = new ModbusRtuClient(this.blockConfig);
      await this.client.connect();
      this.emitFrontend(EModbusRtuEventType.CONNECT_TO_DEVICE);
      this.setReadyStatus();
      this.registerTimer();
    } catch (error) {
      this.emitFrontend(EModbusRtuEventType.NOT_CONNECT_TO_DEVICE);
      await this.emitWorkerError(error);
      this.setCrashStatus();
    }
  }

  private registerTimer() {
    if (
      this.blockConfig.timeRequestSettings.timeRequestOption !==
      ENonRealtimeSettingOption.INTERVAL
    ) {
      return;
    }
    TimersTool.getInstance().register(
      this,
      this.blockConfig.timeRequestSettings,
    );
  }

  private unregisterTimer() {
    TimersTool.getInstance().unregister(this.blockConfig.blockId);
  }

  private async performCommand() {
    if (!this.client?.connected || this.stoppedByUser) {
      return;
    }
    const command = ModbusCommandExecutor.describe(this.blockConfig.command);
    this.setProcessesStatus();
    try {
      this.emitFrontend(EModbusRtuEventType.SEND_MESSAGE, command);
      const result = await this.client.execute(this.blockConfig.command);
      const output = new ArrayNumbersClass(result.data);
      this.emitFrontend(
        EModbusRtuEventType.GET_MESSAGE,
        command,
        result.data.join(","),
      );
      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, output),
      );
      if (!this.stoppedByUser) {
        this.setReadyStatus();
      }
    } catch (error) {
      await this.emitWorkerError(error);
      if (this.client?.connected && !this.stoppedByUser) {
        this.setReadyStatus();
      }
    }
  }

  private async disconnectClient(emitDisconnect: boolean) {
    this.unregisterTimer();
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
    if (emitDisconnect) {
      this.emitFrontend(EModbusRtuEventType.DISCONNECT_FROM_DEVICE);
      this.setStopStatus();
    }
  }

  private async emitWorkerError(error: unknown) {
    const appError =
      error instanceof AppError
        ? error
        : new AppError(
            error instanceof Error
              ? `Ошибка Modbus RTU - ${error.name}, ${error.message}`
              : `Ошибка Modbus RTU`,
            EAppErrorCodes.NetworkConnectionFailed,
          );
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(appError, this.blockConfig),
    );
  }

  private emitFrontend(
    type: EModbusRtuEventType,
    command: string | null = null,
    message?: string,
  ) {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new ModbusRtuEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.blockConfig.comPort,
            this.blockConfig.baudRate,
            command,
            new Date(),
            message,
          ),
        );
      });
  }
}
