import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { AppError } from "../../classes/app-error/app-error.class";
import { InteractionEvent } from "../../classes/events/frontend/internal/interaction-event.class";
import { OutputWorkerData } from "../../classes/workers/output-worker-data/output-worker-data.class";
import {
  ECompiledFrontendIpcChannel,
  ICompiledFrontendBridgePayload,
} from "../../types/api/compiled-mode/compiled-frontend-bridge.type";
import {
  IComNetworkSettings,
  IModbusRtuNetworkSettings,
  IModbusTcpNetworkSettings,
  IMqttClientNetworkSettings,
  ITcpClientNetworkSettings,
  ITcpServerNetworkSettings,
  TDatabaseNetworkSettings,
} from "../../types/api/compiled-mode/network-settings.type";
import { IBaseBlock } from "../../types/blocks/base-block.type";
import { IBaseNetworkBlock } from "../../types/blocks/network-blocks/base-network-block-options.type";
import { IRealtimeNetworkBlock } from "../../types/blocks/network-blocks/realtime-network-block.type";
import { EDataTypes } from "../../types/data-types/base-data-type.type";
import {
  EInteractionEventType,
  IInteractionEvent,
} from "../../types/events/frontend/internal/interaction-event.type";
import { IProjectFile } from "../../types/project/project-file/project-file.type";
import { IScenario } from "../../types/scanarios/scenario.type";
import { IBaseWorker } from "../../types/workers/base-worker.type";
import { EWorkerBlockType } from "../../types/workers/worker-block-types.type";
import { EWorkerStatus } from "../../types/workers/worker-statuses.type";
import { ControlTool } from "../control/control.tool";
import { ControlEventEmitter } from "../event-emitter/control-event-emitter.tool";
import { DebugEventEmitter } from "../event-emitter/debug-event-emitter.tool";
import { BaseEventEmmiterTool } from "../event-emitter/base-event-emitter.tool";
import { ScenarioEventEmitter } from "../event-emitter/scenario-event-emitter.tool";
import { StatusEventEmitter } from "../event-emitter/status-event-emitter.tool";
import { EventEmitterTool } from "../event-emitter/worker-event-emitter.tool";
import type { IScenarioEventName } from "../../types/events/electron/scenario-event.type";
import type { IScenarioRunResult } from "../../types/scanarios/scenario-run-result.type";
import { ICompiledFrontendEmitters } from "../initializator/compiled-workers.factory";
import { EventNamesInitializatorTool } from "../initializator/event-names-initializator.tool";
import { OrchestratorTool } from "../orchestrator/orchestrator.tool";
import { ScenariosTool } from "../scenarios/scenarios.tool";
import { ConverterDataTypeFactory } from "../workers/internal-workers/converter/converter-data-type.factory";
import { ComWorker } from "../workers/network-workers/com/com.worker";
import { DatabaseWorker } from "../workers/network-workers/database/database.worker";
import { ModbusRtuWorker } from "../workers/network-workers/modbus-rtu/modbus-rtu.worker";
import { ModbusTcpWorker } from "../workers/network-workers/modbus-tcp/modbus-tcp.worker";
import { MqttClientWorker } from "../workers/network-workers/mqtt-client/mqtt-client.worker";
import { TcpClientWorker } from "../workers/network-workers/tcp-client/tcp-client.worker";
import { TcpServerWorker } from "../workers/network-workers/tcp-server/tcp-server.worker";

export interface ICompiledModeDeps {
  project: IProjectFile;
  statusEventEmitter: StatusEventEmitter;
  debugEventEmitter: DebugEventEmitter;
  controlEventEmitter: ControlEventEmitter;
  scenarioEventEmitter: ScenarioEventEmitter;
  workersEventEmitter: EventEmitterTool;
  orchestrator: OrchestratorTool;
  scenariosTool: ScenariosTool;
  controlService: ControlTool;
  workers: IBaseWorker<IBaseBlock>[];
  frontendEmitters: ICompiledFrontendEmitters;
  controlEventNames: {
    emergencyEventName: string;
    warningEventName: string;
  };
  messageQueueEventNames: {
    errorEventName: string;
    sendEventName: string;
    giveEventName: string;
  };
  orchestratorEventNames: {
    errorEventName: string;
    sendEventName: string;
    giveEventName: string;
  };
  scenarioEventNames: IScenarioEventName;
}

export interface IWorkerStatusInfo {
  blockId: number;
  blockName: string;
  blockType: EWorkerBlockType;
  status: EWorkerStatus;
  prevStatus: EWorkerStatus;
}

type TBridgeSender = (
  channel: ECompiledFrontendIpcChannel,
  payload: ICompiledFrontendBridgePayload,
) => void;

/**
 * API режима эксплуатации (compiled).
 * Фронтенд командует стартом/стопом и слушает Frontend/Status/Debug/Control emitter'ы через IPC.
 */
export class ApiEntryCompiledModeTool {
  private workersInitialized = false;
  private appRunning = false;
  private bridgeAttached = false;

  readonly statusEventEmitter: StatusEventEmitter;
  readonly debugEventEmitter: DebugEventEmitter;
  readonly controlEventEmitter: ControlEventEmitter;
  readonly scenarioEventEmitter: ScenarioEventEmitter;
  readonly frontendEmitters: ICompiledFrontendEmitters;

  private readonly project: IProjectFile;
  private readonly workersEventEmitter: EventEmitterTool;
  private readonly orchestrator: OrchestratorTool;
  private readonly scenariosTool: ScenariosTool;
  private readonly controlService: ControlTool;
  private readonly workers: IBaseWorker<IBaseBlock>[];
  private readonly workersById: Map<number, IBaseWorker<IBaseBlock>>;
  private readonly controlEventNames: ICompiledModeDeps["controlEventNames"];
  private readonly messageQueueEventNames: ICompiledModeDeps["messageQueueEventNames"];
  private readonly orchestratorEventNames: ICompiledModeDeps["orchestratorEventNames"];
  private readonly scenarioEventNames: IScenarioEventName;

  constructor(deps: ICompiledModeDeps) {
    this.project = deps.project;
    this.statusEventEmitter = deps.statusEventEmitter;
    this.debugEventEmitter = deps.debugEventEmitter;
    this.controlEventEmitter = deps.controlEventEmitter;
    this.scenarioEventEmitter = deps.scenarioEventEmitter;
    this.workersEventEmitter = deps.workersEventEmitter;
    this.orchestrator = deps.orchestrator;
    this.scenariosTool = deps.scenariosTool;
    this.controlService = deps.controlService;
    this.workers = deps.workers;
    this.frontendEmitters = deps.frontendEmitters;
    this.controlEventNames = deps.controlEventNames;
    this.messageQueueEventNames = deps.messageQueueEventNames;
    this.orchestratorEventNames = deps.orchestratorEventNames;
    this.scenarioEventNames = deps.scenarioEventNames;
    this.workersById = new Map(
      deps.workers.map((worker) => [worker.blockConfig.blockId, worker]),
    );
  }

  /** Подписка emitter'ов на отправку во фронтенд (один раз после создания окна). */
  attachFrontendBridge(send: TBridgeSender): void {
    if (this.bridgeAttached) {
      return;
    }
    this.bridgeAttached = true;

    this.wireEmitter(
      this.statusEventEmitter,
      ECompiledFrontendIpcChannel.STATUS,
      send,
    );
    this.wireEmitter(
      this.debugEventEmitter,
      ECompiledFrontendIpcChannel.DEBUG,
      send,
    );
    this.wireEmitter(
      this.controlEventEmitter,
      ECompiledFrontendIpcChannel.CONTROL,
      send,
    );

    this.wireEmitter(
      this.frontendEmitters.tcpServers,
      ECompiledFrontendIpcChannel.TCP_SERVER,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.tcpClients,
      ECompiledFrontendIpcChannel.TCP_CLIENT,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.mqttClients,
      ECompiledFrontendIpcChannel.MQTT_CLIENT,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.com,
      ECompiledFrontendIpcChannel.COM,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.database,
      ECompiledFrontendIpcChannel.DATABASE,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.httpClients,
      ECompiledFrontendIpcChannel.HTTP_CLIENT,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.modbusTcp,
      ECompiledFrontendIpcChannel.MODBUS_TCP,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.modbusRtu,
      ECompiledFrontendIpcChannel.MODBUS_RTU,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.converters,
      ECompiledFrontendIpcChannel.CONVERTER,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.indicators,
      ECompiledFrontendIpcChannel.INDICATORS,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.graphs,
      ECompiledFrontendIpcChannel.GRAPHS,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.media,
      ECompiledFrontendIpcChannel.MEDIA,
      send,
    );
    this.wireEmitter(
      this.frontendEmitters.interactions,
      ECompiledFrontendIpcChannel.INTERACTION,
      send,
    );
    this.wireEmitter(
      this.scenarioEventEmitter,
      ECompiledFrontendIpcChannel.SCENARIO,
      send,
    );
  }

  getProject(): IProjectFile {
    return this.project;
  }

  getScenarios(): IScenario[] {
    return this.project.projectData.scenarios ?? [];
  }

  /** Сценарии, которые фронтенд должен запустить после startApp (сам, не бэкенд). */
  getStartupScenarioIds(): number[] {
    return this.getScenarios()
      .filter((scenario) => scenario.runOnAppStart)
      .map((scenario) => scenario.scenarioId);
  }

  getControlEventNames() {
    return { ...this.controlEventNames };
  }

  getDebugEventNames() {
    return {
      messageQueue: { ...this.messageQueueEventNames },
      orchestrator: { ...this.orchestratorEventNames },
    };
  }

  getScenarioEventNames(): IScenarioEventName {
    return { ...this.scenarioEventNames };
  }

  getWorkerStatuses(): IWorkerStatusInfo[] {
    return this.workers.map((worker) => ({
      blockId: worker.blockConfig.blockId,
      blockName: worker.blockConfig.blockName,
      blockType: worker.blockType,
      status: worker.status,
      prevStatus: worker.prevStatus,
    }));
  }

  isAppRunning(): boolean {
    return this.appRunning;
  }

  /**
   * Старт приложения эксплуатации.
   * Первое включение — `initialize()` у всех Worker'ов;
   * повторный старт после stop — `continue()`.
   * Сценарии с `runOnAppStart` НЕ стартуют здесь — их запускает фронтенд.
   */
  async startApp(): Promise<void> {
    if (this.appRunning) {
      return;
    }
    if (!this.workersInitialized) {
      for (const worker of this.workers) {
        worker.initialize();
      }
      this.workersInitialized = true;
    } else {
      for (const worker of this.workers) {
        worker.continue();
      }
    }
    this.appRunning = true;
  }

  async stopApp(): Promise<void> {
    if (!this.appRunning && !this.workersInitialized) {
      return;
    }
    for (const worker of this.workers) {
      worker.stop();
    }
    this.appRunning = false;
  }

  /** Полная остановка runtime (для выхода из demo-режима конструктора). */
  dispose(): void {
    for (const worker of this.workers) {
      try {
        worker.stop();
      } catch {
        // ignore stop errors during dispose
      }
    }
    this.appRunning = false;
    this.workersInitialized = false;
    this.bridgeAttached = false;
  }

  async startScenario(scenarioId: number): Promise<IScenarioRunResult> {
    const scenario = this.getScenarios().find((item) => item.scenarioId === scenarioId);
    if (!scenario) {
      throw new AppError(
        `Сценарий с id ${scenarioId} не найден`,
        EAppErrorCodes.NotFoundBlockId,
      );
    }
    if (!scenario.userCanInitiate && !scenario.runOnAppStart) {
      throw new AppError(
        `Сценарий с id ${scenarioId} нельзя запускать вручную`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (!this.appRunning) {
      throw new AppError(
        `Нельзя запустить сценарий: приложение не запущено`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return this.scenariosTool.start(scenarioId);
  }

  /** Пользовательский ввод в блок взаимодействия → FrontendInteractionEventEmmiter. */
  emitInteractionEvent(
    blockId: number,
    type: EInteractionEventType,
    value: string,
  ): void {
    const worker = this.requireWorker(blockId, EWorkerBlockType.INTERACTION);
    const emitter = this.frontendEmitters.interactions;
    if (!emitter) {
      throw new AppError(
        `Emitter взаимодействия не инициализирован`,
        EAppErrorCodes.AppRuntime,
      );
    }
    const eventName = EventNamesInitializatorTool.interactionEventName(blockId, type);
    const event: IInteractionEvent = new InteractionEvent(
      worker.blockConfig.blockName,
      blockId,
      type,
      value,
      new Date(),
    );
    emitter.emit(eventName, event);
  }

  /**
   * Ручная отправка данных в блок (если `blockOptions.isCanUserSendData`).
   * Данные уходят через оркестратор как forced send.
   */
  async sendUserData(
    blockId: number,
    dataType: EDataTypes,
    value: unknown,
  ): Promise<void> {
    const worker = this.requireWorker(blockId);
    const config = worker.blockConfig as IBaseBlock & Partial<IBaseNetworkBlock>;
    if (!config.blockOptions?.isCanUserSendData) {
      throw new AppError(
        `Блок с id ${blockId} не принимает данные от пользователя`,
        EAppErrorCodes.BlockNotAcceptData,
      );
    }
    if (!this.appRunning) {
      throw new AppError(
        `Нельзя отправить данные: приложение не запущено`,
        EAppErrorCodes.AppRuntime,
      );
    }
    const data = ConverterDataTypeFactory.fromNative(dataType, value);
    await this.orchestrator.forcedSendData(
      blockId,
      new OutputWorkerData(worker.blockConfig, data),
    );
  }

  async reconnectTcpClient(blockId: number): Promise<void> {
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.TCP_CLIENT);
  }

  async reconnectMqttClient(blockId: number): Promise<void> {
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.MQTT_CLIENT);
  }

  async reconnectCom(blockId: number): Promise<void> {
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.COM);
  }

  async reconnectTcpServer(blockId: number): Promise<void> {
    const worker = this.requireWorker(blockId, EWorkerBlockType.TCP_SERVER) as TcpServerWorker;
    worker.stop();
    worker.initialize();
  }

  async reconnectDatabase(blockId: number): Promise<void> {
    const worker = this.requireWorker(blockId, EWorkerBlockType.DATABASE) as DatabaseWorker;
    worker.stop();
    worker.initialize();
  }

  async reconnectModbusTcp(blockId: number): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.MODBUS_TCP,
    ) as ModbusTcpWorker;
    worker.stop();
    worker.initialize();
  }

  async reconnectModbusRtu(blockId: number): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.MODBUS_RTU,
    ) as ModbusRtuWorker;
    worker.stop();
    worker.initialize();
  }

  async updateTcpClientNetworkSettings(
    blockId: number,
    settings: ITcpClientNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.TCP_CLIENT,
    ) as TcpClientWorker;
    this.assertCanUserReconnect(worker.blockConfig);
    worker.blockConfig.tcpClientHost = settings.host;
    worker.blockConfig.tcpClientPort = settings.port;
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.TCP_CLIENT);
  }

  async updateMqttClientNetworkSettings(
    blockId: number,
    settings: IMqttClientNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.MQTT_CLIENT,
    ) as MqttClientWorker;
    this.assertCanUserReconnect(worker.blockConfig);
    worker.blockConfig.mqttHost = settings.host;
    worker.blockConfig.mqttPort = settings.port;
    if (settings.topic != null) {
      worker.blockConfig.topic = settings.topic;
    }
    if (settings.username !== undefined) {
      worker.blockConfig.username = settings.username ?? undefined;
    }
    if (settings.password !== undefined) {
      worker.blockConfig.password = settings.password ?? undefined;
    }
    if (settings.clientId !== undefined) {
      worker.blockConfig.clientId = settings.clientId ?? undefined;
    }
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.MQTT_CLIENT);
  }

  async updateComNetworkSettings(
    blockId: number,
    settings: IComNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(blockId, EWorkerBlockType.COM) as ComWorker;
    this.assertCanUserReconnect(worker.blockConfig);
    this.applyComSettings(worker.blockConfig, settings);
    await this.reconnectRealtimeWorker(blockId, EWorkerBlockType.COM);
  }

  async updateDatabaseNetworkSettings(
    blockId: number,
    settings: TDatabaseNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.DATABASE,
    ) as DatabaseWorker;
    Object.assign(worker.blockConfig.connectionConfig, settings);
    worker.stop();
    worker.initialize();
  }

  async updateModbusTcpNetworkSettings(
    blockId: number,
    settings: IModbusTcpNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.MODBUS_TCP,
    ) as ModbusTcpWorker;
    worker.blockConfig.tcpHost = settings.host;
    worker.blockConfig.tcpPort = settings.port;
    worker.stop();
    worker.initialize();
  }

  async updateModbusRtuNetworkSettings(
    blockId: number,
    settings: IModbusRtuNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.MODBUS_RTU,
    ) as ModbusRtuWorker;
    this.applyComSettings(worker.blockConfig, settings);
    worker.stop();
    worker.initialize();
  }

  async updateTcpServerNetworkSettings(
    blockId: number,
    settings: ITcpServerNetworkSettings,
  ): Promise<void> {
    const worker = this.requireWorker(
      blockId,
      EWorkerBlockType.TCP_SERVER,
    ) as TcpServerWorker;
    worker.blockConfig.tcpServerPort = settings.port;
    worker.stop();
    worker.initialize();
  }

  /**
   * Пользовательский перезапуск: stop → initialize.
   * Дальнейшие retry при обрыве связи делает сам Worker по `onDisconnect.retryCount`.
   */
  private async reconnectRealtimeWorker(
    blockId: number,
    blockType: EWorkerBlockType,
  ): Promise<void> {
    const worker = this.requireWorker(blockId, blockType);
    const config = worker.blockConfig as IBaseBlock & IRealtimeNetworkBlock;
    if (!config.onDisconnect?.isCanUserReconnect) {
      throw new AppError(
        `Переподключение блока ${blockId} запрещено конфигурацией`,
        EAppErrorCodes.BlockNotAcceptData,
      );
    }
    worker.stop();
    worker.initialize();
  }

  private assertCanUserReconnect(
    config: IBaseBlock & IRealtimeNetworkBlock,
  ): void {
    if (!config.onDisconnect?.isCanUserReconnect) {
      throw new AppError(
        `Изменение сетевых настроек блока ${config.blockId} запрещено конфигурацией`,
        EAppErrorCodes.BlockNotAcceptData,
      );
    }
  }

  private applyComSettings(
    target: {
      comPort: string;
      baudRate: number;
      isParity: boolean;
      dataBits: number;
      stopBits: number;
    },
    settings: IComNetworkSettings,
  ): void {
    if (settings.comPort != null) {
      target.comPort = settings.comPort;
    }
    if (settings.baudRate != null) {
      target.baudRate = settings.baudRate;
    }
    if (settings.isParity != null) {
      target.isParity = settings.isParity;
    }
    if (settings.dataBits != null) {
      target.dataBits = settings.dataBits;
    }
    if (settings.stopBits != null) {
      target.stopBits = settings.stopBits;
    }
  }

  private requireWorker(
    blockId: number,
    blockType?: EWorkerBlockType,
  ): IBaseWorker<IBaseBlock> {
    const worker = this.workersById.get(blockId);
    if (!worker) {
      throw new AppError(
        `Worker с id ${blockId} не найден`,
        EAppErrorCodes.NotFoundBlockId,
      );
    }
    if (blockType != null && worker.blockType !== blockType) {
      throw new AppError(
        `Worker с id ${blockId} имеет тип ${worker.blockType}, ожидался ${blockType}`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return worker;
  }

  private wireEmitter<T>(
    emitter: BaseEventEmmiterTool<T> | null | undefined,
    channel: ECompiledFrontendIpcChannel,
    send: TBridgeSender,
  ): void {
    if (!emitter) {
      return;
    }
    for (const eventName of Object.keys(emitter.events)) {
      emitter.on(eventName, (data) => {
        send(channel, { eventName, data });
      });
    }
  }
}
