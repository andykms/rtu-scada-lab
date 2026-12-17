import type { IConverterBlock } from "../../../../electron/types/blocks/internal-blocks/converter/converter.type";
import type { IGraphBlock } from "../../../../electron/types/blocks/internal-blocks/graphs/graphs.type";
import type { IIndicatorsBlock } from "../../../../electron/types/blocks/internal-blocks/indicators/indicators.type";
import type { IInteractionBlock } from "../../../../electron/types/blocks/internal-blocks/interaction/interaction.type";
import type { IMediaBlock } from "../../../../electron/types/blocks/internal-blocks/media/media.type";
import type { IComBlock } from "../../../../electron/types/blocks/network-blocks/com/com.type";
import type { IDatabaseBlock } from "../../../../electron/types/blocks/network-blocks/database/database.type";
import type { IHttpClientBlock } from "../../../../electron/types/blocks/network-blocks/http-client/http-client.type";
import type { IModbusRtuBlock } from "../../../../electron/types/blocks/network-blocks/modbus/modbus-rtu.type";
import type { IModbusTcpBlock } from "../../../../electron/types/blocks/network-blocks/modbus/modbus-tcp.type";
import type { IMqttClientBlock } from "../../../../electron/types/blocks/network-blocks/mqtt-client/mqtt-client.type";
import type { ITcpClientBlock } from "../../../../electron/types/blocks/network-blocks/tcp-client/tcp-client.type";
import type { ITcpServerBlock } from "../../../../electron/types/blocks/network-blocks/tcp-server/tcp-server.type";
import type { IProjectFile } from "../../../../electron/types/project/project-file/project-file.type";
import type { IControlServiceConfig } from "../../../../electron/types/services/control/control-service.type";
import type { ILoggerServiceConfig } from "../../../../electron/types/services/logger/logger-service.type";
import type { IScenario } from "../../../../electron/types/scanarios/scenario.type";
import type { EAppMode } from "../../../../electron/types/settings/settings.app-mode.type";
import type { ICompiledFrontendBridgePayload } from "../../../../electron/types/api/compiled-mode/compiled-frontend-bridge.type";
import type {
  IComNetworkSettings,
  IModbusRtuNetworkSettings,
  IModbusTcpNetworkSettings,
  IMqttClientNetworkSettings,
  ITcpClientNetworkSettings,
  ITcpServerNetworkSettings,
  TDatabaseNetworkSettings,
} from "../../../../electron/types/api/compiled-mode/network-settings.type";
import type { EDataTypes } from "../../../../electron/types/data-types/base-data-type.type";
import type { EInteractionEventType } from "../../../../electron/types/events/frontend/internal/interaction-event.type";
import type { EWorkerBlockType } from "../../../../electron/types/workers/worker-block-types.type";
import type { EWorkerStatus } from "../../../../electron/types/workers/worker-statuses.type";

export interface IWorkerStatusInfo {
  blockId: number;
  blockName: string;
  blockType: EWorkerBlockType;
  status: EWorkerStatus;
  prevStatus: EWorkerStatus;
}

export interface ICompiledControlEventNames {
  emergencyEventName: string;
  warningEventName: string;
}

export interface ICompiledDebugEventNames {
  messageQueue: {
    errorEventName: string;
    sendEventName: string;
    giveEventName: string;
  };
  orchestrator: {
    errorEventName: string;
    sendEventName: string;
    giveEventName: string;
  };
}

export interface ICompiledScenarioEventNames {
  startEventName: string;
  actionEventName: string;
  endEventName: string;
}

export interface IElectronAPI {
  getAppMode: () => Promise<EAppMode>;

  openProjectFile: (filePath: string) => Promise<IProjectFile>;

  pickAndOpenProjectFile: () => Promise<IProjectFile | null>;

  createProject: (projectName: string) => Promise<IProjectFile>;

  setTcpServerBlock: (
    projectId: number,
    data: ITcpServerBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setTcpClientBlock: (
    projectId: number,
    data: ITcpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setMqttClientBlock: (
    projectId: number,
    data: IMqttClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setModbusRtuBlock: (
    projectId: number,
    data: IModbusRtuBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setModbusTcpBlock: (
    projectId: number,
    data: IModbusTcpBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setHttpClientBlock: (
    projectId: number,
    data: IHttpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setDatabaseBlock: (
    projectId: number,
    data: IDatabaseBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setComBlock: (
    projectId: number,
    data: IComBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setConverterBlock: (
    projectId: number,
    data: IConverterBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setGraphBlock: (
    projectId: number,
    data: IGraphBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setIndicatorsBlock: (
    projectId: number,
    data: IIndicatorsBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setMediaBlock: (
    projectId: number,
    data: IMediaBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setInteractionBlock: (
    projectId: number,
    data: IInteractionBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) => Promise<IProjectFile>;

  setLoggerService: (
    projectId: number,
    data: ILoggerServiceConfig | null,
  ) => Promise<IProjectFile>;

  setControlService: (
    projectId: number,
    data: IControlServiceConfig | null,
  ) => Promise<IProjectFile>;

  setScenario: (projectId: number, data: IScenario) => Promise<IProjectFile>;

  deleteScenario: (
    projectId: number,
    scenarioId: number,
  ) => Promise<IProjectFile>;

  connectBlocks: (
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ) => Promise<IProjectFile>;

  disconnectBlocks: (
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ) => Promise<IProjectFile>;

  deleteBlocks: (
    projectId: number,
    blockIds: number[],
  ) => Promise<IProjectFile>;

  setSceneNodePositions: (
    projectId: number,
    positions: { [nodeId: string]: { x: number; y: number } },
  ) => Promise<IProjectFile>;

  saveProject: (projectId: number) => Promise<string | null>;

  saveProjectAs: (projectId: number) => Promise<string | null>;

  openDemoMode: (project: IProjectFile) => Promise<void>;

  closeDemoMode: () => Promise<void>;

  configureApp: (projectId: number) => Promise<void>;

  // --- Compiled / exploitation mode ---
  compiledGetProject: () => Promise<IProjectFile>;
  compiledGetScenarios: () => Promise<IScenario[]>;
  compiledGetStartupScenarioIds: () => Promise<number[]>;
  compiledGetWorkerStatuses: () => Promise<IWorkerStatusInfo[]>;
  compiledGetControlEventNames: () => Promise<ICompiledControlEventNames>;
  compiledGetDebugEventNames: () => Promise<ICompiledDebugEventNames>;
  compiledGetScenarioEventNames: () => Promise<ICompiledScenarioEventNames>;
  compiledIsAppRunning: () => Promise<boolean>;

  compiledStartApp: () => Promise<void>;
  compiledStopApp: () => Promise<void>;
  compiledStartScenario: (scenarioId: number) => Promise<void>;

  compiledEmitInteractionEvent: (
    blockId: number,
    type: EInteractionEventType,
    value: string,
  ) => Promise<void>;

  compiledSendUserData: (
    blockId: number,
    dataType: EDataTypes,
    value: unknown,
  ) => Promise<void>;

  compiledReconnectTcpClient: (blockId: number) => Promise<void>;
  compiledReconnectMqttClient: (blockId: number) => Promise<void>;
  compiledReconnectCom: (blockId: number) => Promise<void>;
  compiledReconnectTcpServer: (blockId: number) => Promise<void>;
  compiledReconnectDatabase: (blockId: number) => Promise<void>;
  compiledReconnectModbusTcp: (blockId: number) => Promise<void>;
  compiledReconnectModbusRtu: (blockId: number) => Promise<void>;

  compiledUpdateTcpClientNetworkSettings: (
    blockId: number,
    settings: ITcpClientNetworkSettings,
  ) => Promise<void>;
  compiledUpdateMqttClientNetworkSettings: (
    blockId: number,
    settings: IMqttClientNetworkSettings,
  ) => Promise<void>;
  compiledUpdateComNetworkSettings: (
    blockId: number,
    settings: IComNetworkSettings,
  ) => Promise<void>;
  compiledUpdateDatabaseNetworkSettings: (
    blockId: number,
    settings: TDatabaseNetworkSettings,
  ) => Promise<void>;
  compiledUpdateModbusTcpNetworkSettings: (
    blockId: number,
    settings: IModbusTcpNetworkSettings,
  ) => Promise<void>;
  compiledUpdateModbusRtuNetworkSettings: (
    blockId: number,
    settings: IModbusRtuNetworkSettings,
  ) => Promise<void>;
  compiledUpdateTcpServerNetworkSettings: (
    blockId: number,
    settings: ITcpServerNetworkSettings,
  ) => Promise<void>;

  onCompiledStatus: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledDebug: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledControl: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledTcpServer: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledTcpClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledMqttClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledCom: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledDatabase: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledHttpClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledModbusTcp: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledModbusRtu: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledConverter: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledIndicators: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledGraphs: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledMedia: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledInteraction: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
  onCompiledScenario: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => () => void;
}

declare global {
  interface Window {
    electronAPI: IElectronAPI;
  }
}

export {};
