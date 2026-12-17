import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
import type { ITcpServerBlock } from "./types/blocks/network-blocks/tcp-server/tcp-server.type";
import type { ITcpClientBlock } from "./types/blocks/network-blocks/tcp-client/tcp-client.type";
import type { IMqttClientBlock } from "./types/blocks/network-blocks/mqtt-client/mqtt-client.type";
import type { IModbusRtuBlock } from "./types/blocks/network-blocks/modbus/modbus-rtu.type";
import type { IModbusTcpBlock } from "./types/blocks/network-blocks/modbus/modbus-tcp.type";
import type { IHttpClientBlock } from "./types/blocks/network-blocks/http-client/http-client.type";
import type { IDatabaseBlock } from "./types/blocks/network-blocks/database/database.type";
import type { IComBlock } from "./types/blocks/network-blocks/com/com.type";
import type { IConverterBlock } from "./types/blocks/internal-blocks/converter/converter.type";
import type { IGraphBlock } from "./types/blocks/internal-blocks/graphs/graphs.type";
import type { IIndicatorsBlock } from "./types/blocks/internal-blocks/indicators/indicators.type";
import type { IInteractionBlock } from "./types/blocks/internal-blocks/interaction/interaction.type";
import type { IMediaBlock } from "./types/blocks/internal-blocks/media/media.type";
import type { IControlServiceConfig } from "./types/services/control/control-service.type";
import type { ILoggerServiceConfig } from "./types/services/logger/logger-service.type";
import type { IScenario } from "./types/scanarios/scenario.type";
import type { IProjectFile } from "./types/project/project-file/project-file.type";
import type { ICompiledFrontendBridgePayload } from "./types/api/compiled-mode/compiled-frontend-bridge.type";
import type {
  IComNetworkSettings,
  IModbusRtuNetworkSettings,
  IModbusTcpNetworkSettings,
  IMqttClientNetworkSettings,
  ITcpClientNetworkSettings,
  ITcpServerNetworkSettings,
  TDatabaseNetworkSettings,
} from "./types/api/compiled-mode/network-settings.type";
import type { EDataTypes } from "./types/data-types/base-data-type.type";
import type { EInteractionEventType } from "./types/events/frontend/internal/interaction-event.type";

/**
 * Channel names inlined for sandboxed preload (no relative `require` allowed).
 * Keep in sync with `ECompiledFrontendIpcChannel`.
 */
const COMPILED_IPC = {
  STATUS: "compiled:status",
  DEBUG: "compiled:debug",
  CONTROL: "compiled:control",
  TCP_SERVER: "compiled:tcp-server",
  TCP_CLIENT: "compiled:tcp-client",
  MQTT_CLIENT: "compiled:mqtt-client",
  COM: "compiled:com",
  DATABASE: "compiled:database",
  HTTP_CLIENT: "compiled:http-client",
  MODBUS_TCP: "compiled:modbus-tcp",
  MODBUS_RTU: "compiled:modbus-rtu",
  CONVERTER: "compiled:converter",
  INDICATORS: "compiled:indicators",
  GRAPHS: "compiled:graphs",
  MEDIA: "compiled:media",
  INTERACTION: "compiled:interaction",
  SCENARIO: "compiled:scenario",
} as const;

function subscribeCompiledChannel<T = unknown>(
  channel: string,
  callback: (payload: ICompiledFrontendBridgePayload<T>) => void,
): () => void {
  const handler = (
    _event: IpcRendererEvent,
    payload: ICompiledFrontendBridgePayload<T>,
  ) => callback(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld("electronAPI", {
  getAppMode: () => ipcRenderer.invoke("getAppMode"),

  openProjectFile: (filePath: string) =>
    ipcRenderer.invoke("openProjectFile", filePath),

  pickAndOpenProjectFile: () => ipcRenderer.invoke("pickAndOpenProjectFile"),

  createProject: (projectName: string) =>
    ipcRenderer.invoke("createProject", projectName),

  setTcpServerBlock: (
    projectId: number,
    data: ITcpServerBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setTcpServerBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setTcpClientBlock: (
    projectId: number,
    data: ITcpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setTcpClientBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setMqttClientBlock: (
    projectId: number,
    data: IMqttClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setMqttClientBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setModbusRtuBlock: (
    projectId: number,
    data: IModbusRtuBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setModbusRtuBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setModbusTcpBlock: (
    projectId: number,
    data: IModbusTcpBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setModbusTcpBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setHttpClientBlock: (
    projectId: number,
    data: IHttpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setHttpClientBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setDatabaseBlock: (
    projectId: number,
    data: IDatabaseBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setDatabaseBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setComBlock: (
    projectId: number,
    data: IComBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setComBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),

  setConverterBlock: (
    projectId: number,
    data: IConverterBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setConverterBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setGraphBlock: (
    projectId: number,
    data: IGraphBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setGraphBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setIndicatorsBlock: (
    projectId: number,
    data: IIndicatorsBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setIndicatorsBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),
  setMediaBlock: (
    projectId: number,
    data: IMediaBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setMediaBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),

  setInteractionBlock: (
    projectId: number,
    data: IInteractionBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ) =>
    ipcRenderer.invoke(
      "setInteractionBlock",
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    ),

  setLoggerService: (
    projectId: number,
    data: ILoggerServiceConfig | null,
  ) => ipcRenderer.invoke("setLoggerService", projectId, data),

  setControlService: (
    projectId: number,
    data: IControlServiceConfig | null,
  ) => ipcRenderer.invoke("setControlService", projectId, data),

  setScenario: (projectId: number, data: IScenario) =>
    ipcRenderer.invoke("setScenario", projectId, data),

  deleteScenario: (projectId: number, scenarioId: number) =>
    ipcRenderer.invoke("deleteScenario", projectId, scenarioId),

  connectBlocks: (
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ) => ipcRenderer.invoke("connectBlocks", projectId, fromBlockId, toBlockId),

  disconnectBlocks: (
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ) =>
    ipcRenderer.invoke("disconnectBlocks", projectId, fromBlockId, toBlockId),

  deleteBlocks: (projectId: number, blockIds: number[]) =>
    ipcRenderer.invoke("deleteBlocks", projectId, blockIds),

  setSceneNodePositions: (
    projectId: number,
    positions: { [nodeId: string]: { x: number; y: number } },
  ) => ipcRenderer.invoke("setSceneNodePositions", projectId, positions),

  saveProject: (projectId: number) =>
    ipcRenderer.invoke("saveProject", projectId),

  saveProjectAs: (projectId: number) =>
    ipcRenderer.invoke("saveProjectAs", projectId),

  openDemoMode: (project: IProjectFile) =>
    ipcRenderer.invoke("openDemoMode", project),

  closeDemoMode: () => ipcRenderer.invoke("closeDemoMode"),

  configureApp: (projectId: number) =>
    ipcRenderer.invoke("configureApp", projectId),

  // --- Compiled / exploitation mode ---
  compiledGetProject: () => ipcRenderer.invoke("compiled:getProject"),
  compiledGetScenarios: () => ipcRenderer.invoke("compiled:getScenarios"),
  compiledGetStartupScenarioIds: () =>
    ipcRenderer.invoke("compiled:getStartupScenarioIds"),
  compiledGetWorkerStatuses: () =>
    ipcRenderer.invoke("compiled:getWorkerStatuses"),
  compiledGetControlEventNames: () =>
    ipcRenderer.invoke("compiled:getControlEventNames"),
  compiledGetDebugEventNames: () =>
    ipcRenderer.invoke("compiled:getDebugEventNames"),
  compiledGetScenarioEventNames: () =>
    ipcRenderer.invoke("compiled:getScenarioEventNames"),
  compiledIsAppRunning: () => ipcRenderer.invoke("compiled:isAppRunning"),

  compiledStartApp: () => ipcRenderer.invoke("compiled:startApp"),
  compiledStopApp: () => ipcRenderer.invoke("compiled:stopApp"),
  compiledStartScenario: (scenarioId: number) =>
    ipcRenderer.invoke("compiled:startScenario", scenarioId),

  compiledEmitInteractionEvent: (
    blockId: number,
    type: EInteractionEventType,
    value: string,
  ) =>
    ipcRenderer.invoke("compiled:emitInteractionEvent", blockId, type, value),

  compiledSendUserData: (
    blockId: number,
    dataType: EDataTypes,
    value: unknown,
  ) => ipcRenderer.invoke("compiled:sendUserData", blockId, dataType, value),

  compiledReconnectTcpClient: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectTcpClient", blockId),
  compiledReconnectMqttClient: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectMqttClient", blockId),
  compiledReconnectCom: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectCom", blockId),
  compiledReconnectTcpServer: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectTcpServer", blockId),
  compiledReconnectDatabase: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectDatabase", blockId),
  compiledReconnectModbusTcp: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectModbusTcp", blockId),
  compiledReconnectModbusRtu: (blockId: number) =>
    ipcRenderer.invoke("compiled:reconnectModbusRtu", blockId),

  compiledUpdateTcpClientNetworkSettings: (
    blockId: number,
    settings: ITcpClientNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateTcpClientNetworkSettings",
      blockId,
      settings,
    ),
  compiledUpdateMqttClientNetworkSettings: (
    blockId: number,
    settings: IMqttClientNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateMqttClientNetworkSettings",
      blockId,
      settings,
    ),
  compiledUpdateComNetworkSettings: (
    blockId: number,
    settings: IComNetworkSettings,
  ) =>
    ipcRenderer.invoke("compiled:updateComNetworkSettings", blockId, settings),
  compiledUpdateDatabaseNetworkSettings: (
    blockId: number,
    settings: TDatabaseNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateDatabaseNetworkSettings",
      blockId,
      settings,
    ),
  compiledUpdateModbusTcpNetworkSettings: (
    blockId: number,
    settings: IModbusTcpNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateModbusTcpNetworkSettings",
      blockId,
      settings,
    ),
  compiledUpdateModbusRtuNetworkSettings: (
    blockId: number,
    settings: IModbusRtuNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateModbusRtuNetworkSettings",
      blockId,
      settings,
    ),
  compiledUpdateTcpServerNetworkSettings: (
    blockId: number,
    settings: ITcpServerNetworkSettings,
  ) =>
    ipcRenderer.invoke(
      "compiled:updateTcpServerNetworkSettings",
      blockId,
      settings,
    ),

  onCompiledStatus: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.STATUS, callback),
  onCompiledDebug: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.DEBUG, callback),
  onCompiledControl: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.CONTROL, callback),
  onCompiledTcpServer: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.TCP_SERVER, callback),
  onCompiledTcpClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.TCP_CLIENT, callback),
  onCompiledMqttClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.MQTT_CLIENT, callback),
  onCompiledCom: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.COM, callback),
  onCompiledDatabase: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.DATABASE, callback),
  onCompiledHttpClient: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.HTTP_CLIENT, callback),
  onCompiledModbusTcp: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.MODBUS_TCP, callback),
  onCompiledModbusRtu: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.MODBUS_RTU, callback),
  onCompiledConverter: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.CONVERTER, callback),
  onCompiledIndicators: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.INDICATORS, callback),
  onCompiledGraphs: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.GRAPHS, callback),
  onCompiledMedia: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.MEDIA, callback),
  onCompiledInteraction: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.INTERACTION, callback),
  onCompiledScenario: (
    callback: (payload: ICompiledFrontendBridgePayload) => void,
  ) => subscribeCompiledChannel(COMPILED_IPC.SCENARIO, callback),
});
