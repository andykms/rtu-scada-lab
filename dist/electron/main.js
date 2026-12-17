"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const api_entry_compiled_mode_tool_1 = require("./tools/api-entry/api-entry.compiled-mode.tool");
const api_entry_constructor_mode_tool_1 = require("./tools/api-entry/api-entry.constructor-mode.tool");
const initialization_tool_1 = require("./tools/initializator/initialization.tool");
const settings_manager_tool_1 = require("./tools/settings-manager/settings-manager.tool");
const compiled_frontend_bridge_type_1 = require("./types/api/compiled-mode/compiled-frontend-bridge.type");
const serialize_control_alert_1 = require("./tools/api-entry/serialize-control-alert");
let mainWindow = null;
let compiledApi = null;
const initializationTool = new initialization_tool_1.InitializatorTool();
const settingsManager = new settings_manager_tool_1.SettingsManager();
function resolveAppIconPath() {
    const candidates = [
        // Packaged / prod: frontend assets next to electron build output
        path.join(__dirname, "..", "..", "dist", "rtu-scada-frontend", "browser", "rtu-lab-logo.png"),
        // Dev: source public folder
        path.join(__dirname, "..", "..", "src", "rtu-scada-frontend", "public", "rtu-lab-logo.png"),
    ];
    return candidates.find((candidate) => fs.existsSync(candidate));
}
function createWindow() {
    const icon = resolveAppIconPath();
    mainWindow = new electron_1.BrowserWindow({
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
    }
    else {
        const indexPath = path.join(__dirname, "..", "..", "dist", "rtu-scada-frontend", "browser", "index.html");
        mainWindow.loadFile(indexPath);
    }
    mainWindow.on("closed", () => {
        mainWindow = null;
    });
}
function registerConstructorModeHandlers(apiEntryConstructorMode) {
    electron_1.ipcMain.handle("openProjectFile", async (_event, filePath) => {
        return apiEntryConstructorMode.openProjectFile(filePath);
    });
    electron_1.ipcMain.handle("pickAndOpenProjectFile", async () => {
        return apiEntryConstructorMode.pickAndOpenProjectFile();
    });
    electron_1.ipcMain.handle("createProject", async (_event, projectName) => {
        return apiEntryConstructorMode.createNewProject(projectName);
    });
    electron_1.ipcMain.handle("setTcpServerBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setTcpServerBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setTcpClientBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setTcpClientBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setMqttClientBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setMqttBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setModbusRtuBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setModbusRtuBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setModbusTcpBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setModbusTcpBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setHttpClientBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setHttpClientBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setDatabaseBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setDatabaseBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setComBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setComBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setConverterBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setConverterBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setGraphBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setGraphBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setIndicatorsBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setIndicatorsBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setMediaBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setMediaBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setInteractionBlock", async (_event, projectId, data, inputBlocks, outputBlocks) => {
        return apiEntryConstructorMode.setInteractionBlock(projectId, data, inputBlocks, outputBlocks);
    });
    electron_1.ipcMain.handle("setLoggerService", async (_event, projectId, data) => {
        return apiEntryConstructorMode.setLoggerService(projectId, data);
    });
    electron_1.ipcMain.handle("setControlService", async (_event, projectId, data) => {
        return apiEntryConstructorMode.setControlService(projectId, data);
    });
    electron_1.ipcMain.handle("setScenario", async (_event, projectId, data) => {
        return apiEntryConstructorMode.setScenario(projectId, data);
    });
    electron_1.ipcMain.handle("deleteScenario", async (_event, projectId, scenarioId) => {
        return apiEntryConstructorMode.deleteScenario(projectId, scenarioId);
    });
    electron_1.ipcMain.handle("connectBlocks", async (_event, projectId, fromBlockId, toBlockId) => {
        return apiEntryConstructorMode.connectBlocks(projectId, fromBlockId, toBlockId);
    });
    electron_1.ipcMain.handle("disconnectBlocks", async (_event, projectId, fromBlockId, toBlockId) => {
        return apiEntryConstructorMode.disconnectBlocks(projectId, fromBlockId, toBlockId);
    });
    electron_1.ipcMain.handle("deleteBlocks", async (_event, projectId, blockIds) => {
        return apiEntryConstructorMode.deleteBlocks(projectId, blockIds);
    });
    electron_1.ipcMain.handle("setSceneNodePositions", async (_event, projectId, positions) => {
        return apiEntryConstructorMode.setSceneNodePositions(projectId, positions);
    });
    electron_1.ipcMain.handle("saveProject", async () => {
        return apiEntryConstructorMode.saveProjectFile();
    });
    electron_1.ipcMain.handle("saveProjectAs", async () => {
        return apiEntryConstructorMode.saveProjectFileAs();
    });
    electron_1.ipcMain.handle("openDemoMode", async (_event, project) => {
        apiEntryConstructorMode.openDemoMode(project);
        compiledApi = apiEntryConstructorMode.getDemoApi();
        if (compiledApi) {
            attachCompiledFrontendBridge(compiledApi);
        }
    });
    electron_1.ipcMain.handle("closeDemoMode", async () => {
        apiEntryConstructorMode.closeDemoMode();
        compiledApi = null;
    });
}
function requireCompiledApi() {
    if (!compiledApi) {
        throw new Error("Compiled runtime is not available");
    }
    return compiledApi;
}
function registerCompiledModeHandlers() {
    electron_1.ipcMain.handle("compiled:getProject", async () => requireCompiledApi().getProject());
    electron_1.ipcMain.handle("compiled:getScenarios", async () => requireCompiledApi().getScenarios());
    electron_1.ipcMain.handle("compiled:getStartupScenarioIds", async () => requireCompiledApi().getStartupScenarioIds());
    electron_1.ipcMain.handle("compiled:getWorkerStatuses", async () => requireCompiledApi().getWorkerStatuses());
    electron_1.ipcMain.handle("compiled:getControlEventNames", async () => requireCompiledApi().getControlEventNames());
    electron_1.ipcMain.handle("compiled:getDebugEventNames", async () => requireCompiledApi().getDebugEventNames());
    electron_1.ipcMain.handle("compiled:getScenarioEventNames", async () => requireCompiledApi().getScenarioEventNames());
    electron_1.ipcMain.handle("compiled:isAppRunning", async () => requireCompiledApi().isAppRunning());
    electron_1.ipcMain.handle("compiled:startApp", async () => requireCompiledApi().startApp());
    electron_1.ipcMain.handle("compiled:stopApp", async () => requireCompiledApi().stopApp());
    electron_1.ipcMain.handle("compiled:startScenario", async (_event, scenarioId) => requireCompiledApi().startScenario(scenarioId));
    electron_1.ipcMain.handle("compiled:emitInteractionEvent", async (_event, blockId, type, value) => {
        requireCompiledApi().emitInteractionEvent(blockId, type, value);
    });
    electron_1.ipcMain.handle("compiled:sendUserData", async (_event, blockId, dataType, value) => requireCompiledApi().sendUserData(blockId, dataType, value));
    electron_1.ipcMain.handle("compiled:reconnectTcpClient", async (_event, blockId) => requireCompiledApi().reconnectTcpClient(blockId));
    electron_1.ipcMain.handle("compiled:reconnectMqttClient", async (_event, blockId) => requireCompiledApi().reconnectMqttClient(blockId));
    electron_1.ipcMain.handle("compiled:reconnectCom", async (_event, blockId) => requireCompiledApi().reconnectCom(blockId));
    electron_1.ipcMain.handle("compiled:reconnectTcpServer", async (_event, blockId) => requireCompiledApi().reconnectTcpServer(blockId));
    electron_1.ipcMain.handle("compiled:reconnectDatabase", async (_event, blockId) => requireCompiledApi().reconnectDatabase(blockId));
    electron_1.ipcMain.handle("compiled:reconnectModbusTcp", async (_event, blockId) => requireCompiledApi().reconnectModbusTcp(blockId));
    electron_1.ipcMain.handle("compiled:reconnectModbusRtu", async (_event, blockId) => requireCompiledApi().reconnectModbusRtu(blockId));
    electron_1.ipcMain.handle("compiled:updateTcpClientNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateTcpClientNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateMqttClientNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateMqttClientNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateComNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateComNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateDatabaseNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateDatabaseNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateModbusTcpNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateModbusTcpNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateModbusRtuNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateModbusRtuNetworkSettings(blockId, settings));
    electron_1.ipcMain.handle("compiled:updateTcpServerNetworkSettings", async (_event, blockId, settings) => requireCompiledApi().updateTcpServerNetworkSettings(blockId, settings));
}
function attachCompiledFrontendBridge(api) {
    api.attachFrontendBridge((channel, payload) => {
        if (!mainWindow || mainWindow.isDestroyed()) {
            return;
        }
        // Control alerts carry class instances / Buffers — serialize for the renderer.
        if (channel === compiled_frontend_bridge_type_1.ECompiledFrontendIpcChannel.CONTROL) {
            mainWindow.webContents.send(channel, {
                eventName: payload.eventName,
                data: (0, serialize_control_alert_1.serializeControlAlert)(payload.data),
            });
            return;
        }
        mainWindow.webContents.send(channel, payload);
    });
}
electron_1.app.whenReady().then(async () => {
    const apiEntry = await initializationTool.initializeFactory(settingsManager);
    electron_1.ipcMain.handle("getAppMode", async () => {
        const settings = await settingsManager.loadSettings();
        return settings.appMode;
    });
    // Handlers always registered; demo mode can attach runtime later.
    registerCompiledModeHandlers();
    if (apiEntry instanceof api_entry_constructor_mode_tool_1.ApiEntryConstructorMode) {
        registerConstructorModeHandlers(apiEntry);
    }
    else if (apiEntry instanceof api_entry_compiled_mode_tool_1.ApiEntryCompiledModeTool) {
        compiledApi = apiEntry;
    }
    createWindow();
    if (compiledApi) {
        attachCompiledFrontendBridge(compiledApi);
    }
    electron_1.app.on("activate", () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
            if (compiledApi) {
                attachCompiledFrontendBridge(compiledApi);
            }
        }
    });
});
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        electron_1.app.quit();
    }
});
//# sourceMappingURL=main.js.map