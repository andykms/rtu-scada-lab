import { inject, Injectable, NgZone } from "@angular/core";
import { from, Observable } from "rxjs";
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
import type {
  ICompiledControlEventNames,
  ICompiledDebugEventNames,
  ICompiledScenarioEventNames,
  IWorkerStatusInfo,
} from "../../types/electron/electron-api.type";

@Injectable({
  providedIn: "root",
})
export class ElectronAPIService {
  private readonly ngZone = inject(NgZone);

  private fromCompiledChannel(
    subscribe: (
      callback: (payload: ICompiledFrontendBridgePayload) => void,
    ) => () => void,
  ): Observable<ICompiledFrontendBridgePayload> {
    return new Observable((subscriber) => {
      const unsubscribe = subscribe((payload) => {
        this.ngZone.run(() => subscriber.next(payload));
      });
      return () => unsubscribe();
    });
  }

  getAppMode(): Observable<EAppMode> {
    return from(window.electronAPI.getAppMode());
  }

  openProjectFile(filePath: string): Observable<IProjectFile> {
    return from(window.electronAPI.openProjectFile(filePath));
  }

  pickAndOpenProjectFile(): Observable<IProjectFile | null> {
    return from(window.electronAPI.pickAndOpenProjectFile());
  }

  createProject(projectName: string): Observable<IProjectFile> {
    return from(window.electronAPI.createProject(projectName));
  }

  setTcpServerBlock(
    projectId: number,
    data: ITcpServerBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setTcpServerBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setTcpClientBlock(
    projectId: number,
    data: ITcpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setTcpClientBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setMqttClientBlock(
    projectId: number,
    data: IMqttClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setMqttClientBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setModbusRtuBlock(
    projectId: number,
    data: IModbusRtuBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setModbusRtuBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setModbusTcpBlock(
    projectId: number,
    data: IModbusTcpBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setModbusTcpBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setHttpClientBlock(
    projectId: number,
    data: IHttpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setHttpClientBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setDatabaseBlock(
    projectId: number,
    data: IDatabaseBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setDatabaseBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setComBlock(
    projectId: number,
    data: IComBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setComBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setConverterBlock(
    projectId: number,
    data: IConverterBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setConverterBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setGraphBlock(
    projectId: number,
    data: IGraphBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setGraphBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setIndicatorsBlock(
    projectId: number,
    data: IIndicatorsBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setIndicatorsBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setMediaBlock(
    projectId: number,
    data: IMediaBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setMediaBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setInteractionBlock(
    projectId: number,
    data: IInteractionBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setInteractionBlock(
        projectId,
        data,
        inputBlocks,
        outputBlocks,
      ),
    );
  }

  setLoggerService(
    projectId: number,
    data: ILoggerServiceConfig | null,
  ): Observable<IProjectFile> {
    return from(window.electronAPI.setLoggerService(projectId, data));
  }

  setControlService(
    projectId: number,
    data: IControlServiceConfig | null,
  ): Observable<IProjectFile> {
    return from(window.electronAPI.setControlService(projectId, data));
  }

  setScenario(projectId: number, data: IScenario): Observable<IProjectFile> {
    return from(window.electronAPI.setScenario(projectId, data));
  }

  deleteScenario(
    projectId: number,
    scenarioId: number,
  ): Observable<IProjectFile> {
    return from(window.electronAPI.deleteScenario(projectId, scenarioId));
  }

  connectBlocks(
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.connectBlocks(projectId, fromBlockId, toBlockId),
    );
  }

  disconnectBlocks(
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.disconnectBlocks(projectId, fromBlockId, toBlockId),
    );
  }

  deleteBlocks(
    projectId: number,
    blockIds: number[],
  ): Observable<IProjectFile> {
    return from(window.electronAPI.deleteBlocks(projectId, blockIds));
  }

  setSceneNodePositions(
    projectId: number,
    positions: { [nodeId: string]: { x: number; y: number } },
  ): Observable<IProjectFile> {
    return from(
      window.electronAPI.setSceneNodePositions(projectId, positions),
    );
  }

  saveProject(projectId: number): Observable<string | null> {
    return from(window.electronAPI.saveProject(projectId));
  }

  saveProjectAs(projectId: number): Observable<string | null> {
    return from(window.electronAPI.saveProjectAs(projectId));
  }

  openDemoMode(project: IProjectFile): Observable<void> {
    return from(window.electronAPI.openDemoMode(project));
  }

  closeDemoMode(): Observable<void> {
    return from(window.electronAPI.closeDemoMode());
  }

  configureApp(projectId: number): Observable<void> {
    return from(window.electronAPI.configureApp(projectId));
  }

  compiledGetProject(): Observable<IProjectFile> {
    return from(window.electronAPI.compiledGetProject());
  }

  compiledGetScenarios(): Observable<IScenario[]> {
    return from(window.electronAPI.compiledGetScenarios());
  }

  compiledGetStartupScenarioIds(): Observable<number[]> {
    return from(window.electronAPI.compiledGetStartupScenarioIds());
  }

  compiledGetWorkerStatuses(): Observable<IWorkerStatusInfo[]> {
    return from(window.electronAPI.compiledGetWorkerStatuses());
  }

  compiledGetControlEventNames(): Observable<ICompiledControlEventNames> {
    return from(window.electronAPI.compiledGetControlEventNames());
  }

  compiledGetDebugEventNames(): Observable<ICompiledDebugEventNames> {
    return from(window.electronAPI.compiledGetDebugEventNames());
  }

  compiledGetScenarioEventNames(): Observable<ICompiledScenarioEventNames> {
    return from(window.electronAPI.compiledGetScenarioEventNames());
  }

  compiledIsAppRunning(): Observable<boolean> {
    return from(window.electronAPI.compiledIsAppRunning());
  }

  compiledStartApp(): Observable<void> {
    return from(window.electronAPI.compiledStartApp());
  }

  compiledStopApp(): Observable<void> {
    return from(window.electronAPI.compiledStopApp());
  }

  compiledStartScenario(scenarioId: number): Observable<void> {
    return from(window.electronAPI.compiledStartScenario(scenarioId));
  }

  compiledEmitInteractionEvent(
    blockId: number,
    type: EInteractionEventType,
    value: string,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledEmitInteractionEvent(blockId, type, value),
    );
  }

  compiledSendUserData(
    blockId: number,
    dataType: EDataTypes,
    value: unknown,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledSendUserData(blockId, dataType, value),
    );
  }

  compiledReconnectTcpClient(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectTcpClient(blockId));
  }

  compiledReconnectMqttClient(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectMqttClient(blockId));
  }

  compiledReconnectCom(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectCom(blockId));
  }

  compiledReconnectTcpServer(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectTcpServer(blockId));
  }

  compiledReconnectDatabase(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectDatabase(blockId));
  }

  compiledReconnectModbusTcp(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectModbusTcp(blockId));
  }

  compiledReconnectModbusRtu(blockId: number): Observable<void> {
    return from(window.electronAPI.compiledReconnectModbusRtu(blockId));
  }

  compiledUpdateTcpClientNetworkSettings(
    blockId: number,
    settings: ITcpClientNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateTcpClientNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  compiledUpdateMqttClientNetworkSettings(
    blockId: number,
    settings: IMqttClientNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateMqttClientNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  compiledUpdateComNetworkSettings(
    blockId: number,
    settings: IComNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateComNetworkSettings(blockId, settings),
    );
  }

  compiledUpdateDatabaseNetworkSettings(
    blockId: number,
    settings: TDatabaseNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateDatabaseNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  compiledUpdateModbusTcpNetworkSettings(
    blockId: number,
    settings: IModbusTcpNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateModbusTcpNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  compiledUpdateModbusRtuNetworkSettings(
    blockId: number,
    settings: IModbusRtuNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateModbusRtuNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  compiledUpdateTcpServerNetworkSettings(
    blockId: number,
    settings: ITcpServerNetworkSettings,
  ): Observable<void> {
    return from(
      window.electronAPI.compiledUpdateTcpServerNetworkSettings(
        blockId,
        settings,
      ),
    );
  }

  onCompiledStatus(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledStatus(cb),
    );
  }

  onCompiledDebug(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledDebug(cb),
    );
  }

  onCompiledControl(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledControl(cb),
    );
  }

  onCompiledTcpServer(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledTcpServer(cb),
    );
  }

  onCompiledTcpClient(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledTcpClient(cb),
    );
  }

  onCompiledMqttClient(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledMqttClient(cb),
    );
  }

  onCompiledCom(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledCom(cb),
    );
  }

  onCompiledDatabase(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledDatabase(cb),
    );
  }

  onCompiledHttpClient(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledHttpClient(cb),
    );
  }

  onCompiledModbusTcp(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledModbusTcp(cb),
    );
  }

  onCompiledModbusRtu(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledModbusRtu(cb),
    );
  }

  onCompiledConverter(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledConverter(cb),
    );
  }

  onCompiledIndicators(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledIndicators(cb),
    );
  }

  onCompiledGraphs(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledGraphs(cb),
    );
  }

  onCompiledMedia(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledMedia(cb),
    );
  }

  onCompiledInteraction(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledInteraction(cb),
    );
  }

  onCompiledScenario(): Observable<ICompiledFrontendBridgePayload> {
    return this.fromCompiledChannel((cb) =>
      window.electronAPI.onCompiledScenario(cb),
    );
  }
}
