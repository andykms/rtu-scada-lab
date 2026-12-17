import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { AppError } from "../../classes/app-error/app-error.class";
import { DebugEvent } from "../../classes/events/electron/debug-event.class";
import { QueueList } from "../../classes/tools/queue-list/queue-list.class";
import { IBaseBlock } from "../../types/blocks/base-block.type";
import { ENonRealtimeSettingOption } from "../../types/blocks/network-blocks/non-realtime-network-block.type";
import { TTcpServerBlockResponseData } from "../../types/blocks/network-blocks/tcp-server/data-types/tcp-server.response-data.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { EDebugEventType } from "../../types/events/electron/debug-event.type";
import { IQueueWorker } from "../../types/message-queue/queue-worker.type";
import { TQueue } from "../../types/message-queue/queue.type";
import { IInputWorkerData } from "../../types/workers/input-data-worker.type";
import { EWorkerBlockType } from "../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../types/workers/worker-statuses.type";
import { DebugEventEmitter } from "../event-emitter/debug-event-emitter.tool";
import { StatusEventEmitter } from "../event-emitter/status-event-emitter.tool";
import { ComWorker } from "../workers/network-workers/com/com.worker";
import { DatabaseWorker } from "../workers/network-workers/database/database.worker";
import { HttpClientWorker } from "../workers/network-workers/http-client/http-client.worker";
import { ModbusRtuWorker } from "../workers/network-workers/modbus-rtu/modbus-rtu.worker";
import { ModbusTcpWorker } from "../workers/network-workers/modbus-tcp/modbus-tcp.worker";
import { MqttClientWorker } from "../workers/network-workers/mqtt-client/mqtt-client.worker";
import { TcpClientWorker } from "../workers/network-workers/tcp-client/tcp-client.worker";
import { TcpServerWorker } from "../workers/network-workers/tcp-server/tcp-server.worker";
import { ConverterWorker } from "../workers/internal-workers/converter/converter.worker";
import { GraphsWorker } from "../workers/internal-workers/graphs/graphs.worker";
import { IndicatorsWorker } from "../workers/internal-workers/indicators/indicators.worker";
import { InteractionWorker } from "../workers/internal-workers/interaction/interaction.worker";
import { MediaWorker } from "../workers/internal-workers/media/media.worker";

type TInputDeliveredListener = (
  blockId: number,
  data: IInputWorkerData<EDataTypes>,
) => void;

export class MessageQueueTool {
  queue: TQueue = {};
  private readonly inputDeliveredListeners = new Set<TInputDeliveredListener>();

  constructor(
    readonly statusEventEmitter: StatusEventEmitter,
    readonly debugEventEmitter: DebugEventEmitter,
    readonly workers: IQueueWorker[],
    readonly errorEventName: string,
    readonly sendEventName: string,
    readonly giveEventName: string,
  ) {
    this.createDebugEvents();
    this.createWorkerQueues();
    this.createCallbacks();
  }

  onInputDelivered(listener: TInputDeliveredListener): void {
    this.inputDeliveredListeners.add(listener);
  }

  createDebugEvents() {
    this.debugEventEmitter.createEvent(this.errorEventName);
    this.debugEventEmitter.createEvent(this.sendEventName);
    this.debugEventEmitter.createEvent(this.giveEventName);
  }

  createWorkerQueues() {
    this.workers.forEach((worker) => {
      this.queue[worker.blockConfig.blockId] = {
        queue: new QueueList(),
        worker,
        lastStatus: worker.status,
      };
    });
  }

  async addMessage(to: number, data: IInputWorkerData<EDataTypes>) {
    this.emitDebugGiveData(to, data);
    if (this.queue[to].lastStatus === EWorkerStatus.READY) {
      await this.initializeSendDataToWorker(to, data);
    } else {
      this.addDataToQueue(to, data);
    }
  }

  private isEqualDataType(
    worker: IQueueWorker,
    data: IInputWorkerData<EDataTypes>,
  ): boolean {
    switch (worker.blockType) {
      case EWorkerBlockType.TCP_SERVER: {
        const tcpServerBlock = worker as TcpServerWorker;
        return (
          data.data.dataType === tcpServerBlock.blockConfig.typeRequestData
        );
      }
      case EWorkerBlockType.TCP_CLIENT: {
        const tcpClientBlock = worker as TcpClientWorker;
        return (
          data.data.dataType === tcpClientBlock.blockConfig.typeRequestData
        );
      }
      case EWorkerBlockType.MODBUS_RTU: {
        const modbusRtuBlock = worker as ModbusRtuWorker;
        return (
          modbusRtuBlock.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.BY_SIGNAL
        );
      }
      case EWorkerBlockType.MODBUS_TCP: {
        const modbusTcpBlock = worker as ModbusTcpWorker;
        return (
          modbusTcpBlock.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.BY_SIGNAL
        );
      }
      case EWorkerBlockType.MQTT_CLIENT: {
        const mqttClientBlock = worker as MqttClientWorker;
        return (
          data.data.dataType === mqttClientBlock.blockConfig.typeRequestData
        );
      }
      case EWorkerBlockType.COM: {
        const comBlock = worker as ComWorker;
        return data.data.dataType === comBlock.blockConfig.typeRequestData;
      }
      case EWorkerBlockType.DATABASE: {
        const databaseBlock = worker as DatabaseWorker;
        return (
          databaseBlock.typeRequestData != null &&
          data.data.dataType === databaseBlock.typeRequestData
        );
      }
      case EWorkerBlockType.HTTP_CLIENT: {
        const httpClientBlock = worker as HttpClientWorker;
        if (
          httpClientBlock.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.BY_SIGNAL
        ) {
          return true;
        }
        return (
          httpClientBlock.typeRequestData !== EDataTypes.NOTHING &&
          data.data.dataType === httpClientBlock.typeRequestData
        );
      }
      case EWorkerBlockType.CONVERTER: {
        const converterBlock = worker as ConverterWorker;
        return data.data.dataType === converterBlock.blockConfig.inputDataType;
      }
      case EWorkerBlockType.GRAPHS: {
        const graphsBlock = worker as GraphsWorker;
        return graphsBlock.accepts(data);
      }
      case EWorkerBlockType.INDICATORS: {
        const indicatorsBlock = worker as IndicatorsWorker;
        return (
          data.data.dataType === indicatorsBlock.blockConfig.typeRequestData
        );
      }
      case EWorkerBlockType.MEDIA: {
        const mediaBlock = worker as MediaWorker;
        return data.data.dataType === mediaBlock.blockConfig.typeRequestData;
      }
      case EWorkerBlockType.INTERACTION: {
        const interactionBlock = worker as InteractionWorker;
        return interactionBlock.acceptsFeedback(data);
      }
      default:
        return false;
    }
  }

  private createCallbacks() {
    this.workers.forEach((worker) => {
      this.statusEventEmitter.on(
        this.statusEventEmitter.eventNameByBlockConfig(worker.blockConfig),
        async (event) => {
          this.updateWorkerLastStatus(worker, event.status);
          if (event.status === EWorkerStatus.READY) {
            const lastMessage = this.getWorkerCurrQueueMessage(worker);
            if (lastMessage) {
              await this.initializeSendDataToWorker(
                worker.blockConfig.blockId,
                lastMessage,
              );
            }
          }
        },
      );
    });
  }

  private emitDebugNotComparableDataTypes(
    to: number,
    data: IInputWorkerData<EDataTypes>,
  ) {
    this.debugEventEmitter.emit(
      this.errorEventName,
      new DebugEvent(
        EDebugEventType.ERROR,
        new AppError(
          `Block ${this.queue[to].worker.blockConfig.blockId} received data of a type that it does not accept`,
          EAppErrorCodes.DataTypesNotCompatible,
        ),
        undefined,
        data,
      ),
    );
  }

  private emitDebugSendData(to: number, data: IInputWorkerData<EDataTypes>) {
    this.debugEventEmitter.emit(
      this.sendEventName,
      new DebugEvent(
        EDebugEventType.MESSAGE_QUEUE_SEND,
        undefined,
        `Message queue send data to block ${to}`,
        data,
      ),
    );
  }

  private emitDebugGiveData(to: number, data: IInputWorkerData<EDataTypes>) {
    this.debugEventEmitter.emit(
      this.sendEventName,
      new DebugEvent(
        EDebugEventType.MESSAGE_QUEUE_SEND,
        undefined,
        `Message queue give data, next recipient block ${to}`,
        data,
      ),
    );
  }

  private async initializeSendDataToWorker(
    to: number,
    data: IInputWorkerData<EDataTypes>,
  ) {
    if (this.isEqualDataType(this.queue[to].worker, data)) {
      await this.sendDataToWorker(to, data);
      this.emitDebugSendData(to, data);
    } else {
      this.emitDebugNotComparableDataTypes(to, data);
    }
  }

  private async sendDataToWorker(
    to: number,
    data: IInputWorkerData<EDataTypes>,
  ) {
    await this.queue[to].worker.input(data);
    for (const listener of this.inputDeliveredListeners) {
      listener(to, data);
    }
  }

  private addDataToQueue(to: number, data: IInputWorkerData<EDataTypes>) {
    this.queue[to].queue.push(data);
  }

  private updateWorkerLastStatus(
    worker: IQueueWorker,
    newStatus: EWorkerStatus,
  ) {
    this.queue[worker.blockConfig.blockId].lastStatus = newStatus;
  }

  private getWorkerCurrQueueMessage(worker: IQueueWorker) {
    return this.queue[worker.blockConfig.blockId].queue.pop();
  }
}
