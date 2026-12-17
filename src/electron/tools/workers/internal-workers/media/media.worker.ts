import { IMediaBlock } from "../../../../types/blocks/internal-blocks/media/media.type";
import { TMediaBlockRequestData } from "../../../../types/blocks/internal-blocks/media/data-types/media.request-data.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendMediaEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/internal/media-event-emmiter.tool";
import {
  EMediaEventType,
  IMediaEventName,
} from "../../../../types/events/frontend/internal/media-event.type";
import { MediaEvent } from "../../../../classes/events/frontend/internal/media-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { IMediaFrontendPayload, MediaFrontendPayload } from "./media-frontend.payload";
import { MediaStore } from "./media-store";

export class MediaWorker
  extends ACStatusWorker<IMediaBlock>
  implements IBaseWorker<IMediaBlock>, IInputWorker<TMediaBlockRequestData>
{
  readonly blockType = EWorkerBlockType.MEDIA;
  private readonly store: MediaStore;

  constructor(
    readonly blockConfig: IMediaBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendMediaEventEmmiterTool,
    readonly frontendEvents: IMediaEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.store = new MediaStore(blockConfig.maxStoredItems);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  initialize() {
    this.setReadyStatus();
  }

  stop() {
    if (this.status != EWorkerStatus.STOPPED) {
      this.setStopStatus();
    }
  }

  continue() {
    this.setReadyStatus();
  }

  input(packageData: IInputWorkerData<TMediaBlockRequestData>) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    void this.handleInput(packageData);
  }

  private async handleInput(
    packageData: IInputWorkerData<TMediaBlockRequestData>,
  ) {
    this.setProcessesStatus();
    try {
      const mediaType = this.resolveMediaType(packageData.data.dataType);
      const buffer = packageData.data.valueSource;
      const payload = MediaFrontendPayload.create(
        mediaType,
        buffer,
        this.blockConfig.blockId,
        this.blockConfig.downloadConfig,
      );
      this.store.remember(payload);
      await this.saveMedia(buffer, payload);
      this.emitFrontend(payload);
    } catch (error) {
      await this.emitWorkerError(error);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private resolveMediaType(dataType: EDataTypes): TMediaBlockRequestData {
    if (dataType !== this.blockConfig.typeRequestData) {
      throw new AppError(
        `Блок медиа с id ${this.blockConfig.blockId} ожидает тип ${EDataTypes[this.blockConfig.typeRequestData] ?? this.blockConfig.typeRequestData}`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return this.blockConfig.typeRequestData;
  }

  private async saveMedia(buffer: Buffer, payload: IMediaFrontendPayload) {
    try {
      await this.store.saveIfConfigured(
        buffer,
        payload.fileName,
        this.blockConfig.downloadConfig,
      );
    } catch (error) {
      await this.emitWorkerError(
        new AppError(
          `Не удалось сохранить медиафайл: ${error instanceof Error ? error.message : String(error)}`,
          EAppErrorCodes.AppRuntime,
        ),
      );
    }
  }

  private emitFrontend(payload: IMediaFrontendPayload) {
    this.frontendEvents
      .filter((event) => event.type === EMediaEventType.GET_MEDIA)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new MediaEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            EMediaEventType.GET_MEDIA,
            payload.mediaType,
            payload.mimeType,
            payload.fileName,
            payload.dataUrl,
            payload.byteLength,
            new Date(),
          ),
        );
      });
  }

  private async emitWorkerError(error: unknown) {
    const appError =
      error instanceof AppError
        ? error
        : new AppError(String(error), EAppErrorCodes.AppRuntime);
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(appError, this.blockConfig),
    );
  }
}
