import { IConverterBlock } from "../../types/blocks/internal-blocks/converter/converter.type";
import { IGraphBlock } from "../../types/blocks/internal-blocks/graphs/graphs.type";
import { IIndicatorsBlock } from "../../types/blocks/internal-blocks/indicators/indicators.type";
import { IInteractionBlock } from "../../types/blocks/internal-blocks/interaction/interaction.type";
import { IMediaBlock } from "../../types/blocks/internal-blocks/media/media.type";
import { IComBlock } from "../../types/blocks/network-blocks/com/com.type";
import { IDatabaseBlock } from "../../types/blocks/network-blocks/database/database.type";
import { IHttpClientBlock } from "../../types/blocks/network-blocks/http-client/http-client.type";
import { IModbusRtuBlock } from "../../types/blocks/network-blocks/modbus/modbus-rtu.type";
import { IModbusTcpBlock } from "../../types/blocks/network-blocks/modbus/modbus-tcp.type";
import { IMqttClientBlock } from "../../types/blocks/network-blocks/mqtt-client/mqtt-client.type";
import { ITcpClientBlock } from "../../types/blocks/network-blocks/tcp-client/tcp-client.type";
import { ITcpServerBlock } from "../../types/blocks/network-blocks/tcp-server/tcp-server.type";
import { IProjectFile } from "../../types/project/project-file/project-file.type";
import { IControlServiceConfig } from "../../types/services/control/control-service.type";
import { ILoggerServiceConfig } from "../../types/services/logger/logger-service.type";
import { IScenario } from "../../types/scanarios/scenario.type";
import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { AppError } from "../../classes/app-error/app-error.class";
import { FileManager } from "../file-manager/file-manager.tool";
import { ProjectConstructorManager } from "../project-constructor-manager/project-constructor-manager.tool";
import { SettingsManager } from "../settings-manager/settings-manager.tool";
import { ApiEntryCompiledModeTool } from "./api-entry.compiled-mode.tool";

export class ApiEntryConstructorMode {
  private demoApi: ApiEntryCompiledModeTool | null = null;

  constructor(
    private readonly settings: SettingsManager,
    private readonly fileManager: FileManager,
    private readonly projectContructorManager: ProjectConstructorManager,
    private readonly createCompiledRuntime: (
      project: IProjectFile,
    ) => ApiEntryCompiledModeTool,
  ) {}

  /**
   * Демо режима эксплуатации из конструктора.
   * Поднимает runtime по переданному проекту без записи в settings.json.
   */
  openDemoMode(project: IProjectFile): void {
    if (!project?.projectData?.blocks) {
      throw new AppError(
        "Нельзя открыть демо: передан некорректный проект",
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    this.closeDemoMode();
    this.demoApi = this.createCompiledRuntime(project);
  }

  /** Выход из демо: останавливает workers и освобождает runtime. */
  closeDemoMode(): void {
    if (!this.demoApi) {
      return;
    }
    this.demoApi.dispose();
    this.demoApi = null;
  }

  getDemoApi(): ApiEntryCompiledModeTool | null {
    return this.demoApi;
  }

  async openProjectFile(filePath: string): Promise<IProjectFile> {
    const projectFile = await this.fileManager.openProjectFile(filePath);
    this.projectContructorManager.setProjectState(projectFile, filePath);
    return this.projectContructorManager.currProjectState;
  }

  async pickAndOpenProjectFile(): Promise<IProjectFile | null> {
    const filePath = await this.fileManager.pickProjectFilePath();
    if (!filePath) {
      return null;
    }
    return this.openProjectFile(filePath);
  }

  async createNewProject(projectName: string): Promise<IProjectFile> {
    const projectFile = this.projectContructorManager.createNewProject(projectName);
    this.projectContructorManager.setProjectState(projectFile);
    return this.projectContructorManager.currProjectState;
  }

  async setTcpServerBlock(
    projectId: number,
    data: ITcpServerBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setTcpServerBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setTcpClientBlock(
    projectId: number,
    data: ITcpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setTcpClientBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setMqttBlock(
    projectId: number,
    data: IMqttClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setMqttBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setModbusRtuBlock(
    projectId: number,
    data: IModbusRtuBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setModbusRtuBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setModbusTcpBlock(
    projectId: number,
    data: IModbusTcpBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setModbusTcpBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setHttpClientBlock(
    projectId: number,
    data: IHttpClientBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setHttpClientBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setDatabaseBlock(
    projectId: number,
    data: IDatabaseBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setDatabaseBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setComBlock(
    projectId: number,
    data: IComBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setComBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setConverterBlock(
    projectId: number,
    data: IConverterBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setConverterBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setIndicatorsBlock(
    projectId: number,
    data: IIndicatorsBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setIndicatorsBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setGraphBlock(
    projectId: number,
    data: IGraphBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setGraphBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setMediaBlock(
    projectId: number,
    data: IMediaBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setMediaBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setInteractionBlock(
    projectId: number,
    data: IInteractionBlock,
    inputBlocks: number[],
    outputBlocks: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setInteractionBlock(
      projectId,
      data,
      inputBlocks,
      outputBlocks,
    );
    return this.projectContructorManager.currProjectState;
  }

  async setLoggerService(
    projectId: number,
    data: ILoggerServiceConfig | null,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setLoggerService(projectId, data);
    return this.projectContructorManager.currProjectState;
  }

  async setControlService(
    projectId: number,
    data: IControlServiceConfig | null,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setControlService(projectId, data);
    return this.projectContructorManager.currProjectState;
  }

  async setScenario(
    projectId: number,
    data: IScenario,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setScenario(projectId, data);
    return this.projectContructorManager.currProjectState;
  }

  async deleteScenario(
    projectId: number,
    scenarioId: number,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.deleteScenario(projectId, scenarioId);
    return this.projectContructorManager.currProjectState;
  }

  async connectBlocks(
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.connectBlocks(
      projectId,
      fromBlockId,
      toBlockId,
    );
    return this.projectContructorManager.currProjectState;
  }

  async disconnectBlocks(
    projectId: number,
    fromBlockId: number,
    toBlockId: number,
  ): Promise<IProjectFile> {
    await this.projectContructorManager.disconnectBlocks(
      projectId,
      fromBlockId,
      toBlockId,
    );
    return this.projectContructorManager.currProjectState;
  }

  async deleteBlocks(
    projectId: number,
    blockIds: number[],
  ): Promise<IProjectFile> {
    await this.projectContructorManager.deleteBlocks(projectId, blockIds);
    return this.projectContructorManager.currProjectState;
  }

  async setSceneNodePositions(
    projectId: number,
    positions: { [nodeId: string]: { x: number; y: number } },
  ): Promise<IProjectFile> {
    await this.projectContructorManager.setSceneNodePositions(
      projectId,
      positions,
    );
    return this.projectContructorManager.currProjectState;
  }

  async saveProjectFile(): Promise<string | null> {
    return this.fileManager.saveProjectFile(
      this.projectContructorManager.currProjectState,
    );
  }

  async saveProjectFileAs(): Promise<string | null> {
    return this.fileManager.saveProjectFile(
      this.projectContructorManager.currProjectState,
      { forceDialog: true },
    );
  }
}
