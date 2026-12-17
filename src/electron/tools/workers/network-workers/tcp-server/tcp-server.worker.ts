import * as net from "net";

import { ITcpServerBlock } from "../../../../types/blocks/network-blocks/tcp-server/tcp-server.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { TTcpServerBlockRequestData } from "../../../../types/blocks/network-blocks/tcp-server/data-types/tcp-server.request-data.type";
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
import { TTcpServerBlockResponseData } from "../../../../types/blocks/network-blocks/tcp-server/data-types/tcp-server.response-data.type";
import { FrontendTcpServerEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/tcp-server-event-emmiter.tool";
import {
  ETcpServerEventType,
  ITcpServerEventName,
} from "../../../../types/events/frontend/network/tcp-server-event.type";
import { TcpServerEvent } from "../../../../classes/events/frontend/network/tcp-server-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";

export class TcpServerWorker
  extends ACStatusWorker<ITcpServerBlock>
  implements
    IBaseWorker<ITcpServerBlock>,
    IInputWorker<TTcpServerBlockResponseData>
{
  private maxConnections = Infinity;
  readonly blockType = EWorkerBlockType.TCP_SERVER;
  private server: net.Server | null = null;
  private sockets: Map<number, net.Socket> = new Map<number, net.Socket>();
  private connectionIdIndexer = 0;

  constructor(
    readonly blockConfig: ITcpServerBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendTcpServerEventEmmiterTool,
    readonly frontendEvents: ITcpServerEventName[],
    readonly statusEventEmmiter: StatusEventEmitter
  ) {
    super(blockConfig, statusEventEmmiter);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  initialize() {
    this.setInitializeStatus();
    this.server = net.createServer((socket) => {
      if (this.sockets.size >= this.maxConnections) {
        socket.destroy();
        return;
      }
      const connectionId = this.getUniqIndex();
      this.sockets.set(connectionId, socket);

      this.emitFrontendConnectClient(socket, connectionId);

      socket.on("data", async (data) =>
        await this.socketDataListener(data, socket, connectionId),
      );
      socket.on("error", async (error) =>
        await this.socketErrorListener(error, connectionId),
      );
      socket.on("close", () => this.socketCloseListener(socket, connectionId));
      socket.on("end", () => this.socketCloseListener(socket, connectionId));
    });

    this.server.listen(this.blockConfig.tcpServerPort, "127.0.0.1");
    this.server.addListener("error", (error) =>
      this.serverErrorListener(error),
    );
    this.setReadyStatus();
  }

  convertDataType(
    data: Buffer | string,
  ): IBaseDataType<TTcpServerBlockRequestData, unknown> {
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
          typeof data === "string" ? Buffer.from(data as string) : data,
        ) as IAudioDataType;
      case EDataTypes.VIDEO:
        return new VideoClass(
          typeof data === "string" ? Buffer.from(data as string) : data,
        ) as IVideoDataType;
      default:
        throw new AppError(
          `Unsupported data type: ${outputDataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  stop() {
    if (this.status != EWorkerStatus.STOPPED) {
      this.server?.close();
      this.setStopStatus();
    }
  }

  continue() {
    this.setInitializeStatus();
    this.server?.listen(this.blockConfig.tcpServerPort, "127.0.0.1");
    this.setReadyStatus();
  }

  input(packageData: IInputWorkerData<TTcpServerBlockResponseData>) {
    this.setProcessesStatus();
    const bufferData = packageData.data.valueSource;
    for (const socket of this.sockets.entries()) {
      const success = socket[1].write(bufferData);
      if (!success) {
        this.socketCloseListener(socket[1], socket[0]);
      } else {
        this.emitFrontendSendData(bufferData, socket[1], socket[0]);
      }
    }
    this.setReadyStatus();
  }

  private getUniqIndex() {
    this.connectionIdIndexer++;
    while (this.sockets.has(this.connectionIdIndexer)) {
      this.connectionIdIndexer++;
    }
    return this.connectionIdIndexer;
  }

  private async socketDataListener(
    data: string | NonSharedBuffer,
    socket: net.Socket,
    connectionId: number,
  ) {
    try {
      await this.emitOutputData(data);
      this.emitFrontendGetData(data, socket, connectionId);
    } catch (error) {
      await this.eventEmmiter.emitWorkerErrorEvent(
        this.errorEventName,
        new ErrorWorkerData(error as AppError, this.blockConfig),
      );
    }
  }

  private async socketErrorListener(error: Error, connectionId: number) {
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(
        new AppError(
          `Произошла ошибка при подключении клиента к TCP серверу - ${error.name}, ${error.message}`,
          EAppErrorCodes.ClientTeminatedConnection,
        ),
        this.blockConfig,
      ),
    );
    this.sockets.delete(connectionId);
  }

  private socketCloseListener(socket: net.Socket, connectionId: number) {
    this.sockets.delete(connectionId);
    this.emitFrontendDisconnectClient(socket, connectionId);
  }

  private async serverErrorListener(error: Error) {
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(
        new AppError(
          `Произошла ошибка TCP сервера`,
          EAppErrorCodes.PortAlreadyUsed,
        ),
        this.blockConfig,
      ),
    );
    this.setCrashStatus();
  }

  private async emitOutputData(data: string | NonSharedBuffer) {
    await this.eventEmmiter.emitWorkerEvent(
      this.eventName,
      new OutputWorkerData(this.blockConfig, this.convertDataType(data)),
    );
  }

  private emitFrontendGetData(
    data: string | NonSharedBuffer,
    socket: net.Socket,
    connectionId: number,
  ) {
    this.frontendEvents
      .filter(({ type }) => type === ETcpServerEventType.GET_MESSAGE)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new TcpServerEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            ETcpServerEventType.GET_MESSAGE,
            connectionId,
            socket.localAddress ?? "Unknown",
            socket.remoteAddress ?? "Unknown",
            socket.localPort ?? -1,
            socket.remotePort ?? -1,
            new Date(),
            data.toString(),
          ),
        );
      });
  }

  private emitFrontendSendData(
    data: Buffer,
    socket: net.Socket,
    connectionId: number,
  ) {
    this.frontendEvents
      .filter(({ type }) => type === ETcpServerEventType.SEND_MESSAGE)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new TcpServerEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            ETcpServerEventType.SEND_MESSAGE,
            connectionId,
            socket.localAddress ?? "Unknown",
            socket.remoteAddress ?? "Unknown",
            socket.localPort ?? -1,
            socket.remotePort ?? -1,
            new Date(),
            data.toString(),
          ),
        );
      });
  }

  private emitFrontendConnectClient(socket: net.Socket, connectionId: number) {
    this.frontendEvents
      .filter(({ type }) => type === ETcpServerEventType.CLIENT_CONNECT)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new TcpServerEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            ETcpServerEventType.CLIENT_CONNECT,
            connectionId,
            socket.localAddress ?? "Unknown",
            socket.remoteAddress ?? "Unknown",
            socket.localPort ?? -1,
            socket.remotePort ?? -1,
            new Date(),
          ),
        );
      });
  }

  private emitFrontendDisconnectClient(
    socket: net.Socket,
    connectionId: number,
  ) {
    this.frontendEvents
      .filter(({ type }) => type === ETcpServerEventType.CLIENT_DISCONNECT)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new TcpServerEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            ETcpServerEventType.CLIENT_DISCONNECT,
            connectionId,
            socket.localAddress ?? "Unknown",
            socket.remoteAddress ?? "Unknown",
            socket.localPort ?? -1,
            socket.remotePort ?? -1,
            new Date(),
          ),
        );
      });
  }
}
