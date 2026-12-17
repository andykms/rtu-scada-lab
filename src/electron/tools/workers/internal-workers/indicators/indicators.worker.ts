import { IIndicatorsBlock } from "../../../../types/blocks/internal-blocks/indicators/indicators.type";
import { TIndicatorsBlockRequestData } from "../../../../types/blocks/internal-blocks/indicators/data-types/indicators.request-data.type";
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
import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendIndicatorsEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/internal/indicators-event-emmiter.tool";
import {
  EIndicatorsEventType,
  IIndicatorsEventName,
} from "../../../../types/events/frontend/internal/indicators-event.type";
import { IndicatorsEvent } from "../../../../classes/events/frontend/internal/indicators-event.class";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { ConverterNativeReader } from "../converter/converter-native.reader";

export class IndicatorsWorker
  extends ACStatusWorker<IIndicatorsBlock>
  implements
    IBaseWorker<IIndicatorsBlock>,
    IInputWorker<TIndicatorsBlockRequestData>
{
  readonly blockType = EWorkerBlockType.INDICATORS;

  constructor(
    readonly blockConfig: IIndicatorsBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendIndicatorsEventEmmiterTool,
    readonly frontendEvents: IIndicatorsEventName[],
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

  input(packageData: IInputWorkerData<TIndicatorsBlockRequestData>) {
    if (this.status === EWorkerStatus.STOPPED) {
      return;
    }
    void this.handleInput(packageData);
  }

  private async handleInput(
    packageData: IInputWorkerData<TIndicatorsBlockRequestData>,
  ) {
    this.setProcessesStatus();
    try {
      const displayValue = this.formatValue(packageData.data);
      this.emitFrontend(displayValue);

      // Always publish received payload so scenarios/control can observe the block.
      // When response type is NUMBER, also emit a numeric view for downstream edges.
      if (this.blockConfig.typeResponseData === EDataTypes.NUMBER) {
        await this.eventEmmiter.emitWorkerEvent(
          this.eventName,
          new OutputWorkerData(
            this.blockConfig,
            new NumberClass(this.readNumericValue(packageData.data)),
          ),
        );
      } else {
        await this.eventEmmiter.emitWorkerEvent(
          this.eventName,
          new OutputWorkerData(this.blockConfig, packageData.data),
        );
      }
    } catch (error) {
      await this.emitWorkerError(error);
    } finally {
      if (this.status !== EWorkerStatus.STOPPED) {
        this.setReadyStatus();
      }
    }
  }

  private readNumericValue(data: IBaseDataType<EDataTypes, unknown>): number {
    switch (this.blockConfig.typeRequestData) {
      case EDataTypes.NUMBER:
        return ConverterNativeReader.asNumber(data);
      case EDataTypes.STRING: {
        const parsed = Number(ConverterNativeReader.asString(data).trim());
        if (!Number.isFinite(parsed)) {
          throw new AppError(
            `Показатель с id ${this.blockConfig.blockId} получил строку, которую нельзя представить числом`,
            EAppErrorCodes.DataTypesNotCompatible,
          );
        }
        return parsed;
      }
      case EDataTypes.ARRAY_NUMBERS: {
        const values = ConverterNativeReader.asNumberArray(data);
        const index = this.blockConfig.arrayNumbersConfig?.valueIndex;
        if (index == null || index < 0 || index >= values.length) {
          throw new AppError(
            `Индекс значения показателя с id ${this.blockConfig.blockId} выходит за границы массива`,
            EAppErrorCodes.DataTypesNotCompatible,
          );
        }
        return values[index];
      }
      default:
        throw new AppError(
          `Блок показателей с id ${this.blockConfig.blockId} не принимает этот тип данных`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  private formatValue(data: IBaseDataType<EDataTypes, unknown>): string {
    switch (this.blockConfig.typeRequestData) {
      case EDataTypes.STRING:
        return this.withUnit(
          ConverterNativeReader.asString(data),
          this.blockConfig.stringConfig?.unit ?? null,
        );
      case EDataTypes.NUMBER:
        return this.withUnit(
          String(ConverterNativeReader.asNumber(data)),
          this.blockConfig.numberConfig?.unit ?? null,
        );
      case EDataTypes.ARRAY_NUMBERS:
        return this.withUnit(
          String(this.readNumericValue(data)),
          this.blockConfig.arrayNumbersConfig?.numberConfig.unit ?? null,
        );
      default:
        return ConverterNativeReader.toDisplayString(data);
    }
  }

  private withUnit(value: string, unit: string | null): string {
    return unit ? `${value} ${unit}` : value;
  }

  private emitFrontend(value: string) {
    this.frontendEvents
      .filter((event) => event.type === EIndicatorsEventType.GET_VALUE)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new IndicatorsEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            EIndicatorsEventType.GET_VALUE,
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
