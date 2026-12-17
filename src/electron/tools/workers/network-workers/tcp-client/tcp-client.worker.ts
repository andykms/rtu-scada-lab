import * as net from "net";

import { ITcpClientBlock } from "../../../../types/blocks/network-blocks/tcp-client/tcp-client.type";
import { TTcpClientBlockRequestData } from "../../../../types/blocks/network-blocks/tcp-client/data-types/tcp-client.request-data.type";
import { TTcpClientBlockResponseData } from "../../../../types/blocks/network-blocks/tcp-client/data-types/tcp-client.response-data.type";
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
import { FrontendTcpClientEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/tcp-client-event-emmiter.tool";
import {
  ETcpClientEventType,
  ITcpClientEventName,
} from "../../../../types/events/frontend/network/tcp-client-event.type";
import { TcpClientEvent } from "../../../../classes/events/frontend/network/tcp-client-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { EOnDisconnectActions } from "../../../../types/project/state/errors/on-disconnect.type";

export class TcpClientWorker
  extends ACStatusWorker<ITcpClientBlock>
  implements
    IBaseWorker<ITcpClientBlock>,
    IInputWorker<TTcpClientBlockRequestData>
{
  readonly blockType = EWorkerBlockType.TCP_CLIENT;
  private socket: net.Socket | null = null;
  private connectionId = 1;
  private retryLeft = 0;
  private stoppedByUser = false;

  constructor(
    readonly blockConfig: ITcpClientBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendTcpClientEventEmmiterTool,
    readonly frontendEvents: ITcpClientEventName[],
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
  ): IBaseDataType<TTcpClientBlockResponseData, unknown> {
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
      this.destroySocket();
      this.setStopStatus();
    }
  }

  continue() {
    this.stoppedByUser = false;
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.connect();
  }

  input(packageData: IInputWorkerData<TTcpClientBlockRequestData>) {
    if (!this.socket || this.socket.destroyed) {
      return;
    }
    this.setProcessesStatus();
    const bufferData = packageData.data.valueSource;
    const success = this.socket.write(bufferData);
    if (success) {
      this.emitFrontendSendData(bufferData);
    }
    this.setReadyStatus();
  }

  private connect() {
    this.setInitializeStatus();
    this.destroySocket();
    const socket = net.createConnection({
      host: this.blockConfig.tcpClientHost,
      port: this.blockConfig.tcpClientPort,
    });
    this.socket = socket;

    socket.on("connect", () => this.onConnected());
    socket.on("data", async (data) => await this.socketDataListener(data));
    socket.on("error", async (error) => await this.socketErrorListener(error));
    socket.on("close", () => this.socketCloseListener());
  }

  private onConnected() {
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.emitFrontend(ETcpClientEventType.CONNECT_TO_SERVER);
    this.setReadyStatus();
  }

  private async socketDataListener(data: string | NonSharedBuffer) {
    try {
      this.setProcessesStatus();
      await this.emitOutputData(data);
      this.emitFrontendGetData(data);
      this.setReadyStatus();
    } catch (error) {
      await this.eventEmmiter.emitWorkerErrorEvent(
        this.errorEventName,
        new ErrorWorkerData(error as AppError, this.blockConfig),
      );
    }
  }

  private async socketErrorListener(error: Error) {
    this.emitFrontend(
      ETcpClientEventType.NOT_CONNECT_TO_SERVER,
      `${error.name}: ${error.message}`,
    );
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(
        new AppError(
          `Произошла ошибка TCP клиента - ${error.name}, ${error.message}`,
          EAppErrorCodes.NetworkConnectionFailed,
        ),
        this.blockConfig,
      ),
    );
  }

  private socketCloseListener() {
    if (this.stoppedByUser || this.status === EWorkerStatus.STOPPED) {
      return;
    }
    this.emitFrontend(ETcpClientEventType.DISCONNECT_FROM_SERVER);
    void this.handleDisconnect();
  }

  private async handleDisconnect() {
    if (this.retryLeft > 0) {
      this.retryLeft -= 1;
      this.connect();
      return;
    }
    if (this.blockConfig.onDisconnect.action === EOnDisconnectActions.STOP_APP) {
      await this.eventEmmiter.emitWorkerErrorEvent(
        this.errorEventName,
        new ErrorWorkerData(
          new AppError(
            `TCP клиент отключён от сервера, приложение останавливается`,
            EAppErrorCodes.NetworkConnectionFailed,
          ),
          this.blockConfig,
        ),
      );
      this.setCrashStatus();
      return;
    }
    this.setStopStatus();
  }

  private destroySocket() {
    if (!this.socket) {
      return;
    }
    this.socket.removeAllListeners();
    this.socket.destroy();
    this.socket = null;
  }

  private async emitOutputData(data: string | NonSharedBuffer) {
    await this.eventEmmiter.emitWorkerEvent(
      this.eventName,
      new OutputWorkerData(this.blockConfig, this.convertDataType(data)),
    );
  }

  private emitFrontendGetData(data: string | NonSharedBuffer) {
    this.emitFrontend(ETcpClientEventType.GET_MESSAGE, data.toString());
  }

  private emitFrontendSendData(data: Buffer) {
    this.emitFrontend(ETcpClientEventType.SEND_MESSAGE, data.toString());
  }

  private emitFrontend(type: ETcpClientEventType, message?: string) {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new TcpClientEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.connectionId,
            this.blockConfig.tcpClientHost,
            this.blockConfig.tcpClientPort,
            new Date(),
            message,
          ),
        );
      });
  }
}
