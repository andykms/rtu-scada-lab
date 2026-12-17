import { IConverterBlock } from "../../../../types/blocks/internal-blocks/converter/converter.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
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
import { FrontendConverterEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/internal/converter-event-emmiter.tool";
import {
  EConverterEventType,
  IConverterEventName,
} from "../../../../types/events/frontend/internal/converter-event.type";
import { ConverterEvent } from "../../../../classes/events/frontend/internal/converter-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { ConverterFilterMatcher } from "./converter-filter.matcher";
import { ConverterNativeReader } from "./converter-native.reader";
import { ConverterPipelineError } from "./converter-pipeline.error";
import { ConverterTypeTransformer } from "./converter-type.transformer";
import { ConverterValueTransformer } from "./converter-value.transformer";

export class ConverterWorker
  extends ACStatusWorker<IConverterBlock>
  implements IBaseWorker<IConverterBlock>, IInputWorker<EDataTypes>
{
  readonly blockType = EWorkerBlockType.CONVERTER;
  private readonly filterMatcher = new ConverterFilterMatcher();
  private readonly outputDataType: EDataTypes | null;

  constructor(
    readonly blockConfig: IConverterBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendConverterEventEmmiterTool,
    readonly frontendEvents: IConverterEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.outputDataType = ConverterTypeTransformer.resolveOutputType(blockConfig);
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

  input(packageData: IInputWorkerData<EDataTypes>) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    void this.handleInput(packageData);
  }

  private async handleInput(packageData: IInputWorkerData<EDataTypes>) {
    this.setProcessesStatus();
    const incomingDisplay = ConverterNativeReader.toDisplayString(packageData.data);
    this.emitFrontend(EConverterEventType.GET_DATA, incomingDisplay);

    try {
      const typed = ConverterTypeTransformer.convert(
        this.blockConfig,
        packageData.data,
      );
      this.emitFrontend(
        EConverterEventType.TYPE_CONVERTED,
        ConverterNativeReader.toDisplayString(typed),
      );

      const valued = ConverterValueTransformer.convert(this.blockConfig, typed);
      const display = ConverterNativeReader.toDisplayString(valued);
      this.emitFrontend(EConverterEventType.VALUE_CONVERTED, display);

      if (!this.filterMatcher.match(valued, this.blockConfig.filterConfig)) {
        this.emitFrontend(
          EConverterEventType.DATA_FILTERED,
          display,
          "Данные не пропущены фильтром",
        );
        return;
      }

      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, valued),
      );
    } catch (error) {
      await this.handlePipelineError(error, incomingDisplay);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private async handlePipelineError(error: unknown, value: string) {
    const pipelineError =
      error instanceof ConverterPipelineError ? error : null;
    const message =
      pipelineError?.message ??
      (error instanceof AppError ? error.message : String(error));
    this.emitFrontend(
      pipelineError?.stage === "value"
        ? EConverterEventType.VALUE_CONVERT_ERROR
        : EConverterEventType.TYPE_CONVERT_ERROR,
      value,
      message,
    );
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(
        pipelineError ?? new AppError(message, EAppErrorCodes.AppRuntime),
        this.blockConfig,
      ),
    );
  }

  private emitFrontend(
    type: EConverterEventType,
    value: string,
    message?: string,
  ) {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new ConverterEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.blockConfig.inputDataType,
            this.outputDataType,
            value,
            new Date(),
            message,
          ),
        );
      });
  }
}
