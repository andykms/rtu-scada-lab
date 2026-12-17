import { IInteractionBlock } from "../../../../types/blocks/internal-blocks/interaction/interaction.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendInteractionEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/internal/interaction-event-emmiter.tool";
import {
  EInteractionEventType,
  IInteractionEvent,
  IInteractionEventName,
} from "../../../../types/events/frontend/internal/interaction-event.type";
import { InteractionEvent } from "../../../../classes/events/frontend/internal/interaction-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import {
  getInteractionInputDataType,
  getInteractionOutputDataType,
} from "./interaction-data-types";
import { InteractionPayloadBuilder } from "./interaction-payload.builder";

const USER_INTERACTION_EVENT_TYPES: ReadonlySet<EInteractionEventType> = new Set([
  EInteractionEventType.CLICK,
  EInteractionEventType.INPUT_STRING,
  EInteractionEventType.INPUT_NUMBER,
  EInteractionEventType.TOGGLE,
  EInteractionEventType.POSITION_CHANGED,
]);

/**
 * Блок взаимодействия:
 * - подписывается на свой Frontend EventEmitter и ждёт действия пользователя;
 * - по действию валидирует и отдаёт данные в Worker Event Emitter;
 * - через `input` принимает обратную связь и шлёт `GET_FEEDBACK` на фронтенд.
 */
export class InteractionWorker
  extends ACStatusWorker<IInteractionBlock>
  implements IBaseWorker<IInteractionBlock>, IInputWorker<EDataTypes>
{
  readonly blockType = EWorkerBlockType.INTERACTION;
  private readonly feedbackDataType: EDataTypes | null;
  private readonly outputDataType: EDataTypes | null;
  private listening = false;

  constructor(
    readonly blockConfig: IInteractionBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendInteractionEventEmmiterTool,
    readonly frontendEvents: IInteractionEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.feedbackDataType = getInteractionInputDataType(blockConfig);
    this.outputDataType = getInteractionOutputDataType(blockConfig);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  initialize() {
    this.subscribeToUserEvents();
    this.setReadyStatus();
  }

  stop() {
    this.listening = false;
    if (this.status != EWorkerStatus.STOPPED) {
      this.setStopStatus();
    }
  }

  continue() {
    this.subscribeToUserEvents();
    this.setReadyStatus();
  }

  /** Обратная связь от других блоков графа. */
  input(packageData: IInputWorkerData<EDataTypes>) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    void this.handleFeedback(packageData);
  }

  acceptsFeedback(data: IInputWorkerData<EDataTypes>): boolean {
    return (
      this.feedbackDataType != null &&
      data.data.dataType === this.feedbackDataType
    );
  }

  private subscribeToUserEvents() {
    if (this.listening) {
      return;
    }
    this.listening = true;
    this.frontendEvents
      .filter((event) => USER_INTERACTION_EVENT_TYPES.has(event.type))
      .forEach(({ name }) => {
        this.frontendEventEmmiter.on(name, (event) => {
          void this.handleUserEvent(event);
        });
      });
  }

  private async handleUserEvent(event: IInteractionEvent) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    if (
      event.blockId !== this.blockConfig.blockId ||
      !USER_INTERACTION_EVENT_TYPES.has(event.type)
    ) {
      return;
    }
    await this.processUserEvent(event);
  }

  private async processUserEvent(event: IInteractionEvent) {
    if (this.outputDataType == null) {
      await this.emitWorkerError(
        new AppError(
          `Блок взаимодействия с id ${this.blockConfig.blockId} не настроен на отдачу данных`,
          EAppErrorCodes.NotFullConfigurations,
        ),
      );
      return;
    }

    this.setProcessesStatus();
    try {
      const payload = InteractionPayloadBuilder.buildFromUserEvent(
        this.blockConfig,
        event.type,
        event.value,
      );
      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, payload),
      );
    } catch (error) {
      await this.emitWorkerError(error);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private async handleFeedback(packageData: IInputWorkerData<EDataTypes>) {
    if (this.feedbackDataType == null) {
      return;
    }
    this.setProcessesStatus();
    try {
      if (packageData.data.dataType !== this.feedbackDataType) {
        throw new AppError(
          `Блок взаимодействия с id ${this.blockConfig.blockId} не принимает тип ${EDataTypes[packageData.data.dataType] ?? packageData.data.dataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
      }
      const value = InteractionPayloadBuilder.formatFeedbackValue(
        this.blockConfig,
        packageData.data as IBaseDataType<EDataTypes, unknown>,
      );
      if (value == null) {
        return;
      }
      this.emitFeedback(value);
    } catch (error) {
      await this.emitWorkerError(error);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private emitFeedback(value: string) {
    this.frontendEvents
      .filter((event) => event.type === EInteractionEventType.GET_FEEDBACK)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new InteractionEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            EInteractionEventType.GET_FEEDBACK,
            value,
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
