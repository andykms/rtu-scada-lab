import { IHttpClientBlock } from "../../../../types/blocks/network-blocks/http-client/http-client.type";
import { ENonRealtimeSettingOption } from "../../../../types/blocks/network-blocks/non-realtime-network-block.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import { IBaseWorker } from "../../../../types/workers/base-worker.type";
import { IExecutableWorker } from "../../../../types/workers/executable-worker.type";
import { EWorkerBlockType } from "../../../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../../../types/workers/worker-statuses.type";
import { EventEmitterTool } from "../../../event-emitter/worker-event-emitter.tool";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ErrorWorkerData } from "../../../../classes/workers/error-worker-data/error-worker-data.class";
import { OutputWorkerData } from "../../../../classes/workers/output-worker-data/output-worker-data.class";
import { HttpClientEvent } from "../../../../classes/events/frontend/network/http-client-event.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendHttpClientEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/http-client-event-emmiter.tool";
import {
  EHttpClientEventType,
  IHttpClientEventName,
} from "../../../../types/events/frontend/network/http-client-event.type";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { TimersTool } from "../../../timers/timers.tool";
import { HttpFetchClient } from "./http-fetch.client";
import { HttpRequestBuilder, IHttpBuiltRequest } from "./http-request.builder";
import { HttpResponseExtractor } from "./http-response.extractor";

export class HttpClientWorker
  extends ACStatusWorker<IHttpClientBlock>
  implements
    IBaseWorker<IHttpClientBlock>,
    IInputWorker<EDataTypes>,
    IExecutableWorker
{
  readonly blockType = EWorkerBlockType.HTTP_CLIENT;
  private readonly fetchClient = new HttpFetchClient();
  private stoppedByUser = false;
  private intervalArmed = false;
  private inputExecutions = 0;
  private abortController: AbortController | null = null;

  constructor(
    readonly blockConfig: IHttpClientBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendHttpClientEventEmmiterTool,
    readonly frontendEvents: IHttpClientEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  get typeRequestData(): EDataTypes {
    return this.blockConfig.requestData.typeRequestData;
  }

  initialize() {
    this.stoppedByUser = false;
    this.inputExecutions = 0;
    this.setReadyStatus();
    this.registerTimerIf(
      this.blockConfig.timeRequestSettings.timeRequestOption ===
        ENonRealtimeSettingOption.INTERVAL ||
        this.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.INTERVAL_BEFORE_INPUT_DATA,
    );
  }

  stop() {
    this.stoppedByUser = true;
    this.abortController?.abort();
    this.unregisterTimer();
    if (this.status != EWorkerStatus.STOPPED) {
      this.setStopStatus();
    }
  }

  continue() {
    this.stoppedByUser = false;
    this.setReadyStatus();
    this.registerTimerIf(
      this.blockConfig.timeRequestSettings.timeRequestOption ===
        ENonRealtimeSettingOption.INTERVAL ||
        this.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.INTERVAL_BEFORE_INPUT_DATA ||
        (this.blockConfig.timeRequestSettings.timeRequestOption ===
          ENonRealtimeSettingOption.INTERVAL_AFTER_INPUT_DATA &&
          this.intervalArmed),
    );
  }

  execute() {
    void this.performRequest(null);
  }

  input(packageData: IInputWorkerData<EDataTypes>) {
    const option = this.blockConfig.timeRequestSettings.timeRequestOption;
    if (option === ENonRealtimeSettingOption.INTERVAL) {
      return;
    }
    if (!this.canAcceptMoreInput()) {
      return;
    }
    this.inputExecutions += 1;
    void this.performRequest(packageData);
    if (
      option === ENonRealtimeSettingOption.INTERVAL_AFTER_INPUT_DATA &&
      !this.intervalArmed
    ) {
      this.registerTimerIf(true);
    }
  }

  private async performRequest(incoming: IInputWorkerData<EDataTypes> | null) {
    if (this.stoppedByUser) {
      return;
    }
    this.setProcessesStatus();
    this.abortController?.abort();
    this.abortController = new AbortController();
    try {
      const request = HttpRequestBuilder.build(this.blockConfig, incoming);
      this.emitFrontend(EHttpClientEventType.REQUEST, request, request.body);
      const response = await this.fetchClient.send(
        request,
        this.abortController.signal,
      );
      const extracted = await HttpResponseExtractor.extract(
        this.blockConfig,
        response,
      );
      this.emitFrontend(
        EHttpClientEventType.RESPONSE,
        request,
        extracted.getNativeValue(),
        this.headersToRecord(response.headers),
      );
      await this.eventEmmiter.emitWorkerEvent(
        this.eventName,
        new OutputWorkerData(this.blockConfig, extracted),
      );
      if (!this.stoppedByUser) {
        this.setReadyStatus();
      }
    } catch (error) {
      if (this.isAbortError(error)) {
        return;
      }
      await this.emitWorkerError(error);
      if (!this.stoppedByUser) {
        this.setReadyStatus();
      }
    }
  }

  private canAcceptMoreInput(): boolean {
    const count = this.blockConfig.timeRequestSettings.countRequest;
    return count == null || this.inputExecutions < count;
  }

  private registerTimerIf(enabled: boolean) {
    this.unregisterTimer();
    if (!enabled) {
      return;
    }
    this.intervalArmed = true;
    TimersTool.getInstance().register(
      this,
      this.blockConfig.timeRequestSettings,
    );
  }

  private unregisterTimer() {
    TimersTool.getInstance().unregister(this.blockConfig.blockId);
  }

  private headersToRecord(headers: Headers): Record<string, string> {
    const record: Record<string, string> = {};
    headers.forEach((value, key) => {
      record[key] = value;
    });
    return record;
  }

  private isAbortError(error: unknown): boolean {
    return error instanceof Error && error.name === "AbortError";
  }

  private async emitWorkerError(error: unknown) {
    const appError =
      error instanceof AppError
        ? error
        : new AppError(
            error instanceof Error
              ? `Ошибка HTTP клиента - ${error.name}, ${error.message}`
              : `Ошибка HTTP клиента`,
            EAppErrorCodes.NetworkConnectionFailed,
          );
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(appError, this.blockConfig),
    );
  }

  private emitFrontend(
    type: EHttpClientEventType,
    request: IHttpBuiltRequest,
    body: unknown,
    headers = request.headers,
  ) {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new HttpClientEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            request.method,
            request.url,
            headers,
            body,
            new Date(),
          ),
        );
      });
  }
}
