import { SerialPort } from "serialport";

import { IComBlock } from "../../../../types/blocks/network-blocks/com/com.type";
import { TComBlockRequestData } from "../../../../types/blocks/network-blocks/com/data-types/com.request-data.type";
import { TComBlockResponseData } from "../../../../types/blocks/network-blocks/com/data-types/com.response-data.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { StringClass } from "../../../../classes/data-types/string/string.class";
import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { BytesClass } from "../../../../classes/data-types/bytes/bytes.class";
import { ImageClass } from "../../../../classes/data-types/files/image/image.class";
import { AudioClass } from "../../../../classes/data-types/files/audio/audio.class";
import { VideoClass } from "../../../../classes/data-types/files/video/video.class";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { IStringDataType } from "../../../../types/data-types/string/string.type";
import { INumberDataType } from "../../../../types/data-types/number/number.type";
import { IBytesDataType } from "../../../../types/data-types/bytes/bytes.type";
import { IImageDataType } from "../../../../types/data-types/files/image/image.type";
import { IAudioDataType } from "../../../../types/data-types/files/audio/audio.type";
import { IVideoDataType } from "../../../../types/data-types/files/video/video.type";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendComEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/com-event-emmiter.tool";
import {
  EComEventType,
  IComEventName,
} from "../../../../types/events/frontend/network/com-event.type";
import { ComEvent } from "../../../../classes/events/frontend/network/com-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { EOnDisconnectActions } from "../../../../types/project/state/errors/on-disconnect.type";

export class ComWorker
  extends ACStatusWorker<IComBlock>
  implements IBaseWorker<IComBlock>, IInputWorker<TComBlockRequestData>
{
  readonly blockType = EWorkerBlockType.COM;
  private port: SerialPort | null = null;
  private retryLeft = 0;
  private stoppedByUser = false;
  private hasConnected = false;

  constructor(
    readonly blockConfig: IComBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendComEventEmmiterTool,
    readonly frontendEvents: IComEventName[],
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
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.connect();
  }

  convertDataType(
    data: Buffer | string,
  ): IBaseDataType<TComBlockResponseData, unknown> {
    const outputDataType = this.blockConfig.typeResponseData;
    switch (outputDataType) {
      case EDataTypes.STRING:
        return new StringClass(
          typeof data === "string" ? data : Buffer.from(data).toString(),
        ) as IStringDataType;
      case EDataTypes.NUMBER:
        return typeof data === "string"
          ? new NumberClass(Number(data))
          : (new NumberClass(Number(data.toString())) as INumberDataType);
      case EDataTypes.BYTES:
        return new BytesClass(
          typeof data === "string" ? Buffer.from(data) : data,
        ) as IBytesDataType;
      case EDataTypes.IMAGE:
        return new ImageClass(
          typeof data === "string" ? Buffer.from(data) : data,
        ) as IImageDataType;
      case EDataTypes.AUDIO:
        return new AudioClass(
          typeof data === "string" ? Buffer.from(data) : data,
        ) as IAudioDataType;
      case EDataTypes.VIDEO:
        return new VideoClass(
          typeof data === "string" ? Buffer.from(data) : data,
        ) as IVideoDataType;
      default:
        throw new AppError(
          `Unsupported data type: ${outputDataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  stop() {
    this.stoppedByUser = true;
    if (this.status != EWorkerStatus.STOPPED) {
      this.destroyPort();
      this.setStopStatus();
    }
  }

  continue() {
    this.stoppedByUser = false;
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.connect();
  }

  input(packageData: IInputWorkerData<TComBlockRequestData>) {
    if (!this.port?.isOpen) {
      return;
    }
    this.setProcessesStatus();
    const bufferData = packageData.data.valueSource;
    this.port.write(bufferData);
    this.emitFrontend(EComEventType.SEND_DATA, bufferData.toString());
    this.setReadyStatus();
  }

  private connect() {
    this.setInitializeStatus();
    this.destroyPort();
    this.hasConnected = false;

    try {
      const port = new SerialPort({
        path: this.blockConfig.comPort,
        baudRate: this.blockConfig.baudRate,
        dataBits: this.resolveDataBits(),
        stopBits: this.resolveStopBits(),
        parity: this.blockConfig.isParity ? "even" : "none",
        autoOpen: false,
      });
      this.port = port;

      port.on("open", () => this.onOpened());
      port.on("data", async (data) => await this.portDataListener(data));
      port.on("error", async (error) => await this.portErrorListener(error));
      port.on("close", () => this.portCloseListener());

      port.open((error) => {
        if (error) {
          void this.onOpenFailed(error);
        }
      });
    } catch (error) {
      void this.onOpenFailed(error as Error);
    }
  }

  private onOpened() {
    this.hasConnected = true;
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.emitFrontend(EComEventType.CONNECT_TO_COM_PORT);
    this.setReadyStatus();
  }

  private async onOpenFailed(error: Error) {
    this.emitFrontend(
      EComEventType.NOT_CONNECT_TO_COM_PORT,
      `${error.name}: ${error.message}`,
    );
    await this.emitWorkerError(
      `Произошла ошибка COM порта - ${error.name}, ${error.message}`,
    );
    await this.handleDisconnect();
  }

  private async portDataListener(data: Buffer | string) {
    try {
      this.setProcessesStatus();
      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, this.convertDataType(data)),
      );
      this.emitFrontend(
        EComEventType.GET_DATA,
        typeof data === "string" ? data : data.toString(),
      );
      this.setReadyStatus();
    } catch (error) {
      await this.eventEmmiter.emitWorkerErrorEvent(
        this.errorEventName,
        new ErrorWorkerData(error as AppError, this.blockConfig),
      );
    }
  }

  private async portErrorListener(error: Error) {
    if (!this.hasConnected) {
      return;
    }
    await this.emitWorkerError(
      `Произошла ошибка COM порта - ${error.name}, ${error.message}`,
    );
  }

  private portCloseListener() {
    if (this.stoppedByUser || this.status === EWorkerStatus.STOPPED) {
      return;
    }
    if (this.hasConnected) {
      this.emitFrontend(EComEventType.DISCONNECT_FROM_COM_PORT);
    }
    void this.handleDisconnect();
  }

  private async handleDisconnect() {
    if (this.retryLeft > 0) {
      this.retryLeft -= 1;
      this.connect();
      return;
    }
    if (this.blockConfig.onDisconnect.action === EOnDisconnectActions.STOP_APP) {
      await this.emitWorkerError(
        `COM порт отключён, приложение останавливается`,
      );
      this.setCrashStatus();
      return;
    }
    this.setStopStatus();
  }

  private destroyPort() {
    if (!this.port) {
      return;
    }
    this.port.removeAllListeners();
    if (this.port.isOpen) {
      this.port.close();
    }
    this.port.destroy();
    this.port = null;
  }

  private async emitWorkerError(message: string) {
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(
        new AppError(message, EAppErrorCodes.NetworkConnectionFailed),
        this.blockConfig,
      ),
    );
  }

  private emitFrontend(type: EComEventType, data = "") {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new ComEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.blockConfig.comPort,
            this.blockConfig.baudRate,
            data,
            new Date(),
          ),
        );
      });
  }

  private resolveDataBits(): 5 | 6 | 7 | 8 {
    const bits = this.blockConfig.dataBits;
    if (bits === 5 || bits === 6 || bits === 7 || bits === 8) {
      return bits;
    }
    return 8;
  }

  private resolveStopBits(): 1 | 1.5 | 2 {
    const bits = this.blockConfig.stopBits;
    if (bits === 1 || bits === 1.5 || bits === 2) {
      return bits;
    }
    return 1;
  }
}
