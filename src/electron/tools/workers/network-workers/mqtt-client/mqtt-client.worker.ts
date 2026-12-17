import mqtt, { MqttClient } from "mqtt";

import { IMqttClientBlock } from "../../../../types/blocks/network-blocks/mqtt-client/mqtt-client.type";
import { TMqttBlockRequestData } from "../../../../types/blocks/network-blocks/mqtt-client/data-types/mqtt.request-data.type";
import { TMqttBlockResponseData } from "../../../../types/blocks/network-blocks/mqtt-client/data-types/mqtt.response-data.type";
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
import { PdfClass } from "../../../../classes/data-types/files/pdf/pdf.class";
import { JsonClass } from "../../../../classes/data-types/JSON/json.class";
import { AnyFileClass } from "../../../../classes/data-types/files/any-file/any-file.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { IStringDataType } from "../../../../types/data-types/string/string.type";
import { INumberDataType } from "../../../../types/data-types/number/number.type";
import { IBytesDataType } from "../../../../types/data-types/bytes/bytes.type";
import { IImageDataType } from "../../../../types/data-types/files/image/image.type";
import { IAudioDataType } from "../../../../types/data-types/files/audio/audio.type";
import { IVideoDataType } from "../../../../types/data-types/files/video/video.type";
import { IPdfDataType } from "../../../../types/data-types/files/pdf/pdf.type";
import { IJsonDataType } from "../../../../types/data-types/JSON/json.type";
import { IAnyFileDataType } from "../../../../types/data-types/files/any-file/any-file.type";
import { IArrayNumbersDataType } from "../../../../types/data-types/array-numbers/array-numbers.type";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendMqttClientEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/mqtt-client-event-emmiter.tool";
import {
  EMqttEventType,
  IMqttClientEventName,
} from "../../../../types/events/frontend/network/mqtt-client-event.type";
import { MqttClientEvent } from "../../../../classes/events/frontend/network/mqtt-client-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { EOnDisconnectActions } from "../../../../types/project/state/errors/on-disconnect.type";

export class MqttClientWorker
  extends ACStatusWorker<IMqttClientBlock>
  implements
    IBaseWorker<IMqttClientBlock>,
    IInputWorker<TMqttBlockRequestData>
{
  readonly blockType = EWorkerBlockType.MQTT_CLIENT;
  private client: MqttClient | null = null;
  private retryLeft = 0;
  private stoppedByUser = false;
  private hasConnected = false;

  constructor(
    readonly blockConfig: IMqttClientBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendMqttClientEventEmmiterTool,
    readonly frontendEvents: IMqttClientEventName[],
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
  ): IBaseDataType<TMqttBlockResponseData, unknown> {
    const outputDataType = this.blockConfig.typeResponseData;
    const asBuffer = typeof data === "string" ? Buffer.from(data) : data;
    const asText = typeof data === "string" ? data : Buffer.from(data).toString();

    switch (outputDataType) {
      case EDataTypes.STRING:
        return new StringClass(asText) as IStringDataType;
      case EDataTypes.NUMBER:
        return new NumberClass(Number(asText)) as INumberDataType;
      case EDataTypes.BYTES:
        return new BytesClass(asBuffer) as IBytesDataType;
      case EDataTypes.IMAGE:
        return new ImageClass(asBuffer) as IImageDataType;
      case EDataTypes.AUDIO:
        return new AudioClass(asBuffer) as IAudioDataType;
      case EDataTypes.VIDEO:
        return new VideoClass(asBuffer) as IVideoDataType;
      case EDataTypes.PDF:
        return new PdfClass(asBuffer) as IPdfDataType;
      case EDataTypes.ANY_FILE:
        return new AnyFileClass(asBuffer) as IAnyFileDataType;
      case EDataTypes.JSON:
        return new JsonClass(this.parseJsonObject(asText)) as IJsonDataType;
      case EDataTypes.ARRAY_NUMBERS:
        return new ArrayNumbersClass(
          this.parseNumberArray(asText),
        ) as IArrayNumbersDataType;
      case EDataTypes.NOTHING:
        throw new AppError(
          `MQTT client does not emit NOTHING payloads`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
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
      this.destroyClient();
      this.setStopStatus();
    }
  }

  continue() {
    this.stoppedByUser = false;
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.connect();
  }

  input(packageData: IInputWorkerData<TMqttBlockRequestData>) {
    if (!this.client?.connected) {
      return;
    }
    this.setProcessesStatus();
    const bufferData = packageData.data.valueSource;
    this.client.publish(this.blockConfig.topic, bufferData);
    this.emitFrontend(EMqttEventType.SEND_MESSAGE, bufferData.toString());
    this.setReadyStatus();
  }

  private connect() {
    this.setInitializeStatus();
    this.destroyClient();
    this.hasConnected = false;

    const client = mqtt.connect(
      `mqtt://${this.blockConfig.mqttHost}:${this.blockConfig.mqttPort}`,
      {
        clientId: this.blockConfig.clientId,
        username: this.blockConfig.username,
        password: this.blockConfig.password,
        reconnectPeriod: 0,
        clean: true,
        protocolVersion: 4,
      },
    );
    this.client = client;

    client.on("connect", () => this.onConnected());
    client.on("message", async (topic, payload) =>
      await this.messageListener(topic, payload),
    );
    client.on("error", async (error) => await this.clientErrorListener(error));
    client.on("close", () => this.clientCloseListener());
  }

  private onConnected() {
    this.hasConnected = true;
    this.retryLeft = this.blockConfig.onDisconnect.retryCount;
    this.client?.subscribe(this.blockConfig.topic, (error) => {
      if (error) {
        void this.emitWorkerError(
          `Не удалось подписаться на топик MQTT - ${error.message}`,
        );
        return;
      }
      this.emitFrontend(EMqttEventType.CONNECT_TO_BROKER);
      this.setReadyStatus();
    });
  }

  private async messageListener(topic: string, payload: Buffer) {
    if (this.blockConfig.typeResponseData === EDataTypes.NOTHING) {
      this.emitFrontend(EMqttEventType.GET_MESSAGE, payload.toString());
      return;
    }
    try {
      this.setProcessesStatus();
      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, this.convertDataType(payload)),
      );
      this.emitFrontend(EMqttEventType.GET_MESSAGE, payload.toString());
      this.setReadyStatus();
    } catch (error) {
      await this.eventEmmiter.emitWorkerErrorEvent(
        this.errorEventName,
        new ErrorWorkerData(error as AppError, this.blockConfig),
      );
    }
  }

  private async clientErrorListener(error: Error) {
    if (!this.hasConnected) {
      this.emitFrontend(
        EMqttEventType.NOT_CONNECT_TO_DEVICE,
        `${error.name}: ${error.message}`,
      );
    }
    await this.emitWorkerError(
      `Произошла ошибка MQTT клиента - ${error.name}, ${error.message}`,
    );
  }

  private clientCloseListener() {
    if (this.stoppedByUser || this.status === EWorkerStatus.STOPPED) {
      return;
    }
    if (this.hasConnected) {
      this.emitFrontend(EMqttEventType.DISCONNECT_FROM_BROKER);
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
        `MQTT клиент отключён от брокера, приложение останавливается`,
      );
      this.setCrashStatus();
      return;
    }
    this.setStopStatus();
  }

  private destroyClient() {
    if (!this.client) {
      return;
    }
    this.client.removeAllListeners();
    this.client.end(true);
    this.client = null;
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

  private emitFrontend(type: EMqttEventType, message?: string) {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new MqttClientEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.blockConfig.mqttHost,
            this.blockConfig.mqttPort,
            this.resolveClientId(),
            this.blockConfig.topic,
            new Date(),
            message,
          ),
        );
      });
  }

  private resolveClientId(): string {
    return (
      this.client?.options.clientId ??
      this.blockConfig.clientId ??
      ""
    );
  }

  private parseJsonObject(text: string): Object {
    const parsed: unknown = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object") {
      throw new AppError(
        `MQTT payload is not a JSON object`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private parseNumberArray(text: string): number[] {
    const parsed: unknown = JSON.parse(text);
    if (
      !Array.isArray(parsed) ||
      parsed.some((item) => typeof item !== "number")
    ) {
      throw new AppError(
        `MQTT payload is not an array of numbers`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }
}
