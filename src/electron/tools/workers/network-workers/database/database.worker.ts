import { IDatabaseBlock } from "../../../../types/blocks/network-blocks/database/database.type";
import { EDatabaseQueryType } from "../../../../types/blocks/network-blocks/database/database-query-type";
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
import { DatabaseEvent } from "../../../../classes/events/frontend/network/database-event.class";
import {
  IInputWorker,
  IInputWorkerData,
} from "../../../../types/workers/input-data-worker.type";
import { FrontendDatabaseEventEmmiterTool } from "../../../event-emitter/frontend-event-emitters/network/database-event-emmiter.tool";
import {
  EDatabaseEventType,
  IDatabaseEventName,
} from "../../../../types/events/frontend/network/database-event.type";
import { ACStatusWorker } from "../../utils-workers/status.worker";
import { StatusEventEmitter } from "../../../event-emitter/status-event-emitter.tool";
import { TimersTool } from "../../../timers/timers.tool";
import { IDatabaseClient } from "./database-client.type";
import { createDatabaseClient } from "./database-client.factory";
import { DatabasePayloadResolver } from "./database-payload.resolver";

export class DatabaseWorker
  extends ACStatusWorker<IDatabaseBlock>
  implements
    IBaseWorker<IDatabaseBlock>,
    IInputWorker<EDataTypes>,
    IExecutableWorker
{
  readonly blockType = EWorkerBlockType.DATABASE;
  private client: IDatabaseClient | null = null;
  private stoppedByUser = false;

  constructor(
    readonly blockConfig: IDatabaseBlock,
    readonly eventEmmiter: EventEmitterTool,
    readonly eventName: string,
    readonly errorEventName: string,
    readonly frontendEventEmmiter: FrontendDatabaseEventEmmiterTool,
    readonly frontendEvents: IDatabaseEventName[],
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    super(blockConfig, statusEventEmmiter);
    this.eventEmmiter.createWorkerEvent(eventName);
    this.eventEmmiter.createWorkerErrorEvent(errorEventName);
    this.frontendEvents.forEach(({ name }) =>
      this.frontendEventEmmiter.createEvent(name),
    );
  }

  get typeRequestData(): EDataTypes | null {
    switch (this.blockConfig.queryType) {
      case EDatabaseQueryType.RAW:
        return this.blockConfig.rawQueryConfig?.typeRequestData ?? null;
      case EDatabaseQueryType.INSERT:
        return this.blockConfig.insertQueryConfig?.typeRequestData ?? null;
      case EDatabaseQueryType.UPDATE:
        return this.blockConfig.updateQueryConfig?.typeRequestData ?? null;
      default:
        return null;
    }
  }

  initialize() {
    this.stoppedByUser = false;
    void this.connectClient();
  }

  stop() {
    this.stoppedByUser = true;
    this.unregisterTimer();
    if (this.status != EWorkerStatus.STOPPED) {
      void this.disconnectClient(true);
    }
  }

  continue() {
    this.stoppedByUser = false;
    void this.connectClient();
  }

  execute() {
    void this.performQuery(null);
  }

  input(packageData: IInputWorkerData<EDataTypes>) {
    if (!this.client?.connected) {
      return;
    }
    const option = this.blockConfig.timeRequestSettings.timeRequestOption;
    if (
      option !== ENonRealtimeSettingOption.BY_INPUT_DATA &&
      option !== ENonRealtimeSettingOption.BY_SIGNAL
    ) {
      return;
    }
    void this.performQuery(packageData);
  }

  private async connectClient() {
    this.setInitializeStatus();
    this.unregisterTimer();
    try {
      this.client = createDatabaseClient(this.blockConfig);
      await this.client.connect();
      this.emitFrontend(EDatabaseEventType.CONNECT_TO_DB);
      this.setReadyStatus();
      this.registerTimer();
    } catch (error) {
      console.log(error)
      this.emitFrontend(EDatabaseEventType.NOT_CONNECT_TO_DB);
      await this.emitWorkerError(error);
      this.setCrashStatus();
    }
  }

  private registerTimer() {
    if (
      this.blockConfig.timeRequestSettings.timeRequestOption !==
      ENonRealtimeSettingOption.INTERVAL
    ) {
      return;
    }
    TimersTool.getInstance().register(
      this,
      this.blockConfig.timeRequestSettings,
    );
  }

  private unregisterTimer() {
    TimersTool.getInstance().unregister(this.blockConfig.blockId);
  }

  private async performQuery(incoming: IInputWorkerData<EDataTypes> | null) {
    if (!this.client?.connected || this.stoppedByUser) {
      return;
    }
    this.setProcessesStatus();
    try {
      this.emitFrontend(
        EDatabaseEventType.SEND_REQUEST,
        this.describeOutgoingRequest(incoming),
      );
      const result = await this.executeConfiguredQuery(incoming);
      this.emitFrontend(
        EDatabaseEventType.GET_RESPONSE,
        this.serializeQueryResult(result),
      );
      this.setReadyStatus();
    } catch (error) {
      await this.emitWorkerError(error);
      if (this.client?.connected && !this.stoppedByUser) {
        this.setReadyStatus();
      }
    }
  }

  private async executeConfiguredQuery(
    incoming: IInputWorkerData<EDataTypes> | null,
  ) {
    if (!this.client) {
      throw new AppError(
        `Клиент базы данных не создан`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    switch (this.blockConfig.queryType) {
      case EDatabaseQueryType.RAW: {
        const config = this.blockConfig.rawQueryConfig;
        if (!config?.query) {
          throw new AppError(
            `Не задан RAW-запрос`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return this.client.query(config.query);
      }
      case EDatabaseQueryType.INSERT: {
        const config = this.blockConfig.insertQueryConfig;
        if (!config) {
          throw new AppError(
            `Не задана конфигурация INSERT`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return this.client.insert(
          config,
          DatabasePayloadResolver.resolveColumns(config.values, incoming),
        );
      }
      case EDatabaseQueryType.UPDATE: {
        const config = this.blockConfig.updateQueryConfig;
        if (!config) {
          throw new AppError(
            `Не задана конфигурация UPDATE`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return this.client.update(
          config,
          DatabasePayloadResolver.resolveColumns(config.updatedValues, incoming),
          DatabasePayloadResolver.resolveFilters(config.filters, incoming),
        );
      }
      default:
        throw new AppError(
          `Неизвестный тип запроса БД`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private async disconnectClient(emitDisconnect: boolean) {
    this.unregisterTimer();
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
    if (emitDisconnect) {
      this.emitFrontend(EDatabaseEventType.DISCONNECT_FROM_DB);
      this.setStopStatus();
    }
  }

  private async emitWorkerError(error: unknown) {
    const appError =
      error instanceof AppError
        ? error
        : new AppError(
            error instanceof Error
              ? `Ошибка базы данных - ${error.name}, ${error.message}`
              : `Ошибка базы данных`,
            EAppErrorCodes.NetworkConnectionFailed,
          );
    await this.eventEmmiter.emitWorkerErrorEvent(
      this.errorEventName,
      new ErrorWorkerData(appError, this.blockConfig),
    );
  }

  private describeOutgoingRequest(
    incoming: IInputWorkerData<EDataTypes> | null,
  ): string {
    try {
      switch (this.blockConfig.queryType) {
        case EDatabaseQueryType.RAW:
          return JSON.stringify({
            queryType: this.blockConfig.queryType,
            query: this.blockConfig.rawQueryConfig?.query ?? null,
          });
        case EDatabaseQueryType.INSERT: {
          const config = this.blockConfig.insertQueryConfig;
          return JSON.stringify({
            queryType: this.blockConfig.queryType,
            table: config?.table ?? null,
            values: config
              ? DatabasePayloadResolver.resolveColumns(config.values, incoming)
              : null,
          });
        }
        case EDatabaseQueryType.UPDATE: {
          const config = this.blockConfig.updateQueryConfig;
          return JSON.stringify({
            queryType: this.blockConfig.queryType,
            table: config?.table ?? null,
            values: config
              ? DatabasePayloadResolver.resolveColumns(
                  config.updatedValues,
                  incoming,
                )
              : null,
            filters: config
              ? DatabasePayloadResolver.resolveFilters(config.filters, incoming)
              : null,
          });
        }
        default:
          return JSON.stringify({ queryType: this.blockConfig.queryType });
      }
    } catch (error) {
      return JSON.stringify({
        queryType: this.blockConfig.queryType,
        error:
          error instanceof Error
            ? error.message
            : `Не удалось описать запрос БД: ${String(error)}`,
      });
    }
  }

  private serializeQueryResult(result: {
    rows: unknown[];
    rowCount: number;
  }): string {
    try {
      return JSON.stringify({
        rowCount: result.rowCount,
        rows: result.rows,
      });
    } catch {
      return `rowCount=${result.rowCount}; rows=[unserializable]`;
    }
  }

  private emitFrontend(type: EDatabaseEventType, data = "") {
    this.frontendEvents
      .filter((event) => event.type === type)
      .forEach(({ name }) => {
        this.frontendEventEmmiter.emit(
          name,
          new DatabaseEvent(
            this.blockConfig.blockName,
            this.blockConfig.blockId,
            type,
            this.blockConfig.databaseVariant,
            data,
            new Date(),
          ),
        );
      });
  }
}
