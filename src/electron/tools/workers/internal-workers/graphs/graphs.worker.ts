import { IGraphBlock } from "../../../../types/blocks/internal-blocks/graphs/graphs.type";
import { IGraphLineSource } from "../../../../types/blocks/internal-blocks/graphs/data-types/graph-configs/graphs.line-config.type";
import { IGraphSource } from "../../../../types/blocks/internal-blocks/graphs/data-types/graph-configs/graphs.source.type";
import { TGraphBlockRequestData } from "../../../../types/blocks/internal-blocks/graphs/data-types/graphs.request-data.type";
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
import { FrontendGraphsEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/internal/graphs-event-emmiter.tool";
import {
  EGraphsEventType,
  IGraphsEventName,
} from "../../../../types/events/frontend/internal/graphs-event.type";
import { GraphsEvent } from "../../../../classes/events/frontend/internal/graphs-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { ConverterNativeReader } from "../converter/converter-native.reader";
import { getGraphSources } from "./graphs-sources";

export class GraphsWorker
  extends ACStatusWorker<IGraphBlock>
  implements IBaseWorker<IGraphBlock>, IInputWorker<TGraphBlockRequestData>
{
  readonly blockType = EWorkerBlockType.GRAPHS;

  constructor(
    readonly blockConfig: IGraphBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendGraphsEventEmmiterTool,
    readonly frontendEvents: IGraphsEventName[],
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

  accepts(data: IInputWorkerData<EDataTypes>): boolean {
    const source = this.findSource(data.initiatorId);
    return source != null && source.typeRequestData === data.data.dataType;
  }

  input(packageData: IInputWorkerData<TGraphBlockRequestData>) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    void this.handleInput(packageData);
  }

  private async handleInput(
    packageData: IInputWorkerData<TGraphBlockRequestData>,
  ) {
    this.setProcessesStatus();
    try {
      const source = this.findSource(packageData.initiatorId);
      if (!source) {
        throw new AppError(
          `Блок графиков с id ${this.blockConfig.blockId} не принимает данные от блока с id ${packageData.initiatorId}`,
          EAppErrorCodes.BlockNotAcceptData,
        );
      }
      this.emitFrontend(source.sourceBlockId, this.formatValue(source, packageData));
    } catch (error) {
      await this.emitWorkerError(error);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private findSource(sourceBlockId: number): IGraphSource | undefined {
    return getGraphSources(this.blockConfig).find(
      (source) => source.sourceBlockId === sourceBlockId,
    );
  }

  private formatValue(
    source: IGraphSource,
    packageData: IInputWorkerData<TGraphBlockRequestData>,
  ): string {
    if (source.typeRequestData === EDataTypes.NUMBER) {
      const value = String(ConverterNativeReader.asNumber(packageData.data));
      return this.withUnit(value, this.sourceUnit(source));
    }
    return ConverterNativeReader.asString(packageData.data);
  }

  private sourceUnit(source: IGraphSource): string | null {
    return this.isLineSource(source) ? source.unit : null;
  }

  private isLineSource(source: IGraphSource): source is IGraphLineSource {
    return "unit" in source;
  }

  private withUnit(value: string, unit: string | null): string {
    return unit ? `${value} ${unit}` : value;
  }

  private emitFrontend(sourceBlockId: number, value: string) {
    this.frontendEvents
      .filter((event) => event.type === EGraphsEventType.GET_VALUE)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new GraphsEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            EGraphsEventType.GET_VALUE,
            sourceBlockId,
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
