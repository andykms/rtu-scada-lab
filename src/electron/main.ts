import { app, BrowserWindow, ipcMain } from "electron";
import * as fs from "fs";
import * as path from "path";
import { ApiEntryCompiledModeTool } from "./tools/api-entry/api-entry.compiled-mode.tool";
import { ApiEntryConstructorMode } from "./tools/api-entry/api-entry.constructor-mode.tool";
import { InitializatorTool } from "./tools/initializator/initialization.tool";
import { SettingsManager } from "./tools/settings-manager/settings-manager.tool";
import {
  IComNetworkSettings,
  IModbusRtuNetworkSettings,
  IModbusTcpNetworkSettings,
  IMqttClientNetworkSettings,
  ITcpClientNetworkSettings,
  ITcpServerNetworkSettings,
  TDatabaseNetworkSettings,
} from "./types/api/compiled-mode/network-settings.type";
import { ITcpServerBlock } from "./types/blocks/network-blocks/tcp-server/tcp-server.type";
import { ITcpClientBlock } from "./types/blocks/network-blocks/tcp-client/tcp-client.type";
import { IMqttClientBlock } from "./types/blocks/network-blocks/mqtt-client/mqtt-client.type";
import { IModbusRtuBlock } from "./types/blocks/network-blocks/modbus/modbus-rtu.type";
import { IModbusTcpBlock } from "./types/blocks/network-blocks/modbus/modbus-tcp.type";
import { IHttpClientBlock } from "./types/blocks/network-blocks/http-client/http-client.type";
import { IDatabaseBlock } from "./types/blocks/network-blocks/database/database.type";
import { IComBlock } from "./types/blocks/network-blocks/com/com.type";
import { IConverterBlock } from "./types/blocks/internal-blocks/converter/converter.type";
import { IGraphBlock } from "./types/blocks/internal-blocks/graphs/graphs.type";
import { IIndicatorsBlock } from "./types/blocks/internal-blocks/indicators/indicators.type";
import { IInteractionBlock } from "./types/blocks/internal-blocks/interaction/interaction.type";
import { IMediaBlock } from "./types/blocks/internal-blocks/media/media.type";
import { IControlServiceConfig } from "./types/services/control/control-service.type";
import { ILoggerServiceConfig } from "./types/services/logger/logger-service.type";
import { IScenario } from "./types/scanarios/scenario.type";
import { IProjectFile } from "./types/project/project-file/project-file.type";
import { EDataTypes } from "./types/data-types/base-data-type.type";
import { EInteractionEventType } from "./types/events/frontend/internal/interaction-event.type";
import { ECompiledFrontendIpcChannel } from "./types/api/compiled-mode/compiled-frontend-bridge.type";
import { serializeControlAlert } from "./tools/api-entry/serialize-control-alert";
import type { IControlAlert } from "./types/services/control/control-alert-base.type";

let mainWindow: BrowserWindow | null = null;
let compiledApi: ApiEntryCompiledModeTool | null = null;
const initializationTool = new InitializatorTool();
const settingsManager = new SettingsManager();

function resolveAppIconPath(): string | undefined {
  const candidates = [
    // Packaged / prod: frontend assets next to electron build output
    path.join(
      __dirname,
      "..",
      "..",
      "dist",
      "rtu-scada-frontend",
      "browser",
      "rtu-lab-logo.png",
    ),
    // Dev: source public folder
    path.join(
      __dirname,
      "..",
      "..",
      "src",
      "rtu-scada-frontend",
      "public",
      "rtu-lab-logo.png",
    ),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function createWindow() {
  const icon = resolveAppIconPath();
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  const devServerUrl = process.env.ELECTRON_START_URL;

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(
      __dirname,
      "..",
      "..",
      "dist",
      "rtu-scada-frontend",
      "browser",
      "index.html",
    );
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function registerConstructorModeHandlers(
  apiEntryConstructorMode: ApiEntryConstructorMode,
): void {
  ipcMain.handle("openProjectFile", async (_event, filePath: string) => {
    return apiEntryConstructorMode.openProjectFile(filePath);
  });

  ipcMain.handle("pickAndOpenProjectFile", async () => {
    return apiEntryConstructorMode.pickAndOpenProjectFile();
  });

  ipcMain.handle("createProject", async (_event, projectName: string) => {
    return apiEntryConstructorMode.createNewProject(projectName);
  });

  ipcMain.handle(
    "setTcpServerBlock",
    async (
      _event,
      projectId: number,
      data: ITcpServerBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setTcpServerBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setTcpClientBlock",
    async (
      _event,
      projectId: number,
      data: ITcpClientBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setTcpClientBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setMqttClientBlock",
    async (
      _event,
      projectId: number,
      data: IMqttClientBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setMqttBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setModbusRtuBlock",
    async (
      _event,
      projectId: number,
      data: IModbusRtuBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setModbusRtuBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setModbusTcpBlock",
    async (
      _event,
      projectId: number,
      data: IModbusTcpBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setModbusTcpBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setHttpClientBlock",
    async (
      _event,
      projectId: number,
      data: IHttpClientBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setHttpClientBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setDatabaseBlock",
    async (
      _event,
      projectId: number,
      data: IDatabaseBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setDatabaseBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setComBlock",
    async (
      _event,
      projectId: number,
      data: IComBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setComBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setConverterBlock",
    async (
      _event,
      projectId: number,
      data: IConverterBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setConverterBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setGraphBlock",
    async (
      _event,
      projectId: number,
      data: IGraphBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setGraphBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setIndicatorsBlock",
    async (
      _event,
      projectId: number,
      data: IIndicatorsBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setIndicatorsBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setMediaBlock",
    async (
      _event,
      projectId: number,
      data: IMediaBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setMediaBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setInteractionBlock",
    async (
      _event,
      projectId: number,
      data: IInteractionBlock,
      inputBlocks: number[],
      outputBlocks: number[],
    ) => {
      return apiEntryConstructorMode.setInteractionBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      );
    },
  );

  ipcMain.handle(
    "setLoggerService",
    async (_event, projectId: number, data: ILoggerServiceConfig | null) => {
      return apiEntryConstructorMode.setLoggerService(projectId, data);
    },
  );

  ipcMain.handle(
    "setControlService",
    async (_event, projectId: number, data: IControlServiceConfig | null) => {
      return apiEntryConstructorMode.setControlService(projectId, data);
    },
  );

  ipcMain.handle(
    "setScenario",
    async (_event, projectId: number, data: IScenario) => {
      return apiEntryConstructorMode.setScenario(projectId, data);
    },
  );

  ipcMain.handle(
    "deleteScenario",
    async (_event, projectId: number, scenarioId: number) => {
      return apiEntryConstructorMode.deleteScenario(projectId, scenarioId);
    },
  );

  ipcMain.handle(
    "connectBlocks",
    async (
      _event,
      projectId: number,
      fromBlockId: number,
      toBlockId: number,
    ) => {
      return apiEntryConstructorMode.connectBlocks(
        projectId,
        fromBlockId,
        toBlockId,
      );
    },
  );

  ipcMain.handle(
    "disconnectBlocks",
    async (
      _event,
      projectId: number,
      fromBlockId: number,
      toBlockId: number,
    ) => {
      return apiEntryConstructorMode.disconnectBlocks(
        projectId,
        fromBlockId,
        toBlockId,
      );
    },
  );

  ipcMain.handle(
    "deleteBlocks",
    async (_event, projectId: number, blockIds: number[]) => {
      return apiEntryConstructorMode.deleteBlocks(projectId, blockIds);
    },
  );

  ipcMain.handle(
    "setSceneNodePositions",
    async (
      _event,
      projectId: number,
      positions: { [nodeId: string]: { x: number; y: number } },
    ) => {
      return apiEntryConstructorMode.setSceneNodePositions(projectId, positions);
    },
  );

  ipcMain.handle("saveProject", async () => {
    return apiEntryConstructorMode.saveProjectFile();
  });

  ipcMain.handle("saveProjectAs", async () => {
    return apiEntryConstructorMode.saveProjectFileAs();
  });

  ipcMain.handle(
    "openDemoMode",
    async (_event, project: IProjectFile) => {
      apiEntryConstructorMode.openDemoMode(project);
      compiledApi = apiEntryConstructorMode.getDemoApi();
      if (compiledApi) {
        attachCompiledFrontendBridge(compiledApi);
      }
    },
  );

  ipcMain.handle("closeDemoMode", async () => {
    apiEntryConstructorMode.closeDemoMode();
    compiledApi = null;
  });
}

function requireCompiledApi(): ApiEntryCompiledModeTool {
  if (!compiledApi) {
    throw new Error("Compiled runtime is not available");
  }
  return compiledApi;
}

function registerCompiledModeHandlers(): void {
  ipcMain.handle("compiled:getProject", async () =>
    requireCompiledApi().getProject(),
  );
  ipcMain.handle("compiled:getScenarios", async () =>
    requireCompiledApi().getScenarios(),
  );
  ipcMain.handle("compiled:getStartupScenarioIds", async () =>
    requireCompiledApi().getStartupScenarioIds(),
  );
  ipcMain.handle("compiled:getWorkerStatuses", async () =>
    requireCompiledApi().getWorkerStatuses(),
  );
  ipcMain.handle("compiled:getControlEventNames", async () =>
    requireCompiledApi().getControlEventNames(),
  );
  ipcMain.handle("compiled:getDebugEventNames", async () =>
    requireCompiledApi().getDebugEventNames(),
  );
  ipcMain.handle("compiled:getScenarioEventNames", async () =>
    requireCompiledApi().getScenarioEventNames(),
  );
  ipcMain.handle("compiled:isAppRunning", async () =>
    requireCompiledApi().isAppRunning(),
  );

  ipcMain.handle("compiled:startApp", async () => requireCompiledApi().startApp());
  ipcMain.handle("compiled:stopApp", async () => requireCompiledApi().stopApp());
  ipcMain.handle("compiled:startScenario", async (_event, scenarioId: number) =>
    requireCompiledApi().startScenario(scenarioId),
  );

  ipcMain.handle(
    "compiled:emitInteractionEvent",
    async (
      _event,
      blockId: number,
      type: EInteractionEventType,
      value: string,
    ) => {
      requireCompiledApi().emitInteractionEvent(blockId, type, value);
    },
  );

  ipcMain.handle(
    "compiled:sendUserData",
    async (
      _event,
      blockId: number,
      dataType: EDataTypes,
      value: unknown,
    ) => requireCompiledApi().sendUserData(blockId, dataType, value),
  );

  ipcMain.handle("compiled:reconnectTcpClient", async (_event, blockId: number) =>
    requireCompiledApi().reconnectTcpClient(blockId),
  );
  ipcMain.handle("compiled:reconnectMqttClient", async (_event, blockId: number) =>
    requireCompiledApi().reconnectMqttClient(blockId),
  );
  ipcMain.handle("compiled:reconnectCom", async (_event, blockId: number) =>
    requireCompiledApi().reconnectCom(blockId),
  );
  ipcMain.handle("compiled:reconnectTcpServer", async (_event, blockId: number) =>
    requireCompiledApi().reconnectTcpServer(blockId),
  );
  ipcMain.handle("compiled:reconnectDatabase", async (_event, blockId: number) =>
    requireCompiledApi().reconnectDatabase(blockId),
  );
  ipcMain.handle("compiled:reconnectModbusTcp", async (_event, blockId: number) =>
    requireCompiledApi().reconnectModbusTcp(blockId),
  );
  ipcMain.handle("compiled:reconnectModbusRtu", async (_event, blockId: number) =>
    requireCompiledApi().reconnectModbusRtu(blockId),
  );

  ipcMain.handle(
    "compiled:updateTcpClientNetworkSettings",
    async (_event, blockId: number, settings: ITcpClientNetworkSettings) =>
      requireCompiledApi().updateTcpClientNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateMqttClientNetworkSettings",
    async (_event, blockId: number, settings: IMqttClientNetworkSettings) =>
      requireCompiledApi().updateMqttClientNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateComNetworkSettings",
    async (_event, blockId: number, settings: IComNetworkSettings) =>
      requireCompiledApi().updateComNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateDatabaseNetworkSettings",
    async (_event, blockId: number, settings: TDatabaseNetworkSettings) =>
      requireCompiledApi().updateDatabaseNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateModbusTcpNetworkSettings",
    async (_event, blockId: number, settings: IModbusTcpNetworkSettings) =>
      requireCompiledApi().updateModbusTcpNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateModbusRtuNetworkSettings",
    async (_event, blockId: number, settings: IModbusRtuNetworkSettings) =>
      requireCompiledApi().updateModbusRtuNetworkSettings(blockId, settings),
  );
  ipcMain.handle(
    "compiled:updateTcpServerNetworkSettings",
    async (_event, blockId: number, settings: ITcpServerNetworkSettings) =>
      requireCompiledApi().updateTcpServerNetworkSettings(blockId, settings),
  );
}

function attachCompiledFrontendBridge(api: ApiEntryCompiledModeTool): void {
  api.attachFrontendBridge((channel, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return;
    }
    // Control alerts carry class instances / Buffers — serialize for the renderer.
    if (channel === ECompiledFrontendIpcChannel.CONTROL) {
      mainWindow.webContents.send(channel, {
        eventName: payload.eventName,
        data: serializeControlAlert(payload.data as IControlAlert),
      });
      return;
    }
    mainWindow.webContents.send(channel, payload);
  });
}

app.whenReady().then(async () => {
  const apiEntry = await initializationTool.initializeFactory(settingsManager);

  ipcMain.handle("getAppMode", async () => {
    const settings = await settingsManager.loadSettings();
    return settings.appMode;
  });

  // Handlers always registered; demo mode can attach runtime later.
  registerCompiledModeHandlers();

  if (apiEntry instanceof ApiEntryConstructorMode) {
    registerConstructorModeHandlers(apiEntry);
  } else if (apiEntry instanceof ApiEntryCompiledModeTool) {
    compiledApi = apiEntry;
  }

  createWindow();
  if (compiledApi) {
    attachCompiledFrontendBridge(compiledApi);
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      if (compiledApi) {
        attachCompiledFrontendBridge(compiledApi);
      }
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
