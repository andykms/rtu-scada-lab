import { EAppMode } from "../../types/settings/settings.app-mode.type";
import { ISettings } from "../../types/settings/settings.type";
import { IProjectFile } from "../../types/project/project-file/project-file.type";
import { ApiEntryCompiledModeTool } from "../api-entry/api-entry.compiled-mode.tool";
import { ApiEntryConstructorMode } from "../api-entry/api-entry.constructor-mode.tool";
import { ControlTool } from "../control/control.tool";
import { ControlEventEmitter } from "../event-emitter/control-event-emitter.tool";
import { DebugEventEmitter } from "../event-emitter/debug-event-emitter.tool";
import { ScenarioEventEmitter } from "../event-emitter/scenario-event-emitter.tool";
import { StatusEventEmitter } from "../event-emitter/status-event-emitter.tool";
import { EventEmitterTool } from "../event-emitter/worker-event-emitter.tool";
import { FileManager } from "../file-manager/file-manager.tool";
import { MessageQueueTool } from "../message-queue/message-queue.tool";
import { OrchestratorTool } from "../orchestrator/orchestrator.tool";
import { ProjectConstructorManager } from "../project-constructor-manager/project-constructor-manager.tool";
import { ScenariosTool } from "../scenarios/scenarios.tool";
import { SettingsManager } from "../settings-manager/settings-manager.tool";
import { CompiledWorkersFactory } from "./compiled-workers.factory";
import { EventNamesInitializatorTool } from "./event-names-initializator.tool";

export type TAppApiEntry = ApiEntryConstructorMode | ApiEntryCompiledModeTool;

export class InitializatorTool {
  settings: ISettings | null = null;

  async initializeFactory(
    settingsManager: SettingsManager,
  ): Promise<TAppApiEntry | null> {
    this.settings = await settingsManager.ensureSettingsFile();
    if (this.settings.appMode === EAppMode.COMPILED) {
      if (!this.settings.compiledModeConfig?.project) {
        return null;
      }
      return this.createCompiledRuntime(this.settings.compiledModeConfig.project);
    }

    const fileManager = new FileManager();
    const projectContructorManager = new ProjectConstructorManager();
    return new ApiEntryConstructorMode(
      settingsManager,
      fileManager,
      projectContructorManager,
      (project) => this.createCompiledRuntime(project),
    );
  }
  
  createCompiledRuntime(project: IProjectFile): ApiEntryCompiledModeTool {
    const statusEventEmitter = new StatusEventEmitter();
    const workersEventEmitter = new EventEmitterTool();
    const debugEventEmitter = new DebugEventEmitter();
    const controlEventEmitter = new ControlEventEmitter();

    const bundle = CompiledWorkersFactory.create(
      project,
      workersEventEmitter,
      statusEventEmitter,
    );

    const messageQueueEvents = EventNamesInitializatorTool.createMessageQueueEvents();
    const messageQueue = new MessageQueueTool(
      statusEventEmitter,
      debugEventEmitter,
      bundle.inputWorkers,
      messageQueueEvents.errorEventName,
      messageQueueEvents.sendEventName,
      messageQueueEvents.giveEventName,
    );

    const orchestratorEvents = EventNamesInitializatorTool.createOrchestratorEvents();
    const orchestrator = new OrchestratorTool(
      project.projectData.edges,
      messageQueue,
      debugEventEmitter,
      orchestratorEvents.errorEventName,
      orchestratorEvents.sendEventName,
      orchestratorEvents.giveEventName,
    );

    const controlServiceEvents =
      EventNamesInitializatorTool.createControlServiceEvents();
    const controlService = new ControlTool(
      project.projectData.services.control,
      orchestrator,
      workersEventEmitter,
      bundle.workerEvents,
      controlEventEmitter,
      controlServiceEvents.emergencyEventName,
      controlServiceEvents.warningEventName,
      bundle.workers,
    );

    const scenarioEventEmitter = new ScenarioEventEmitter();
    const scenarioEventNames = EventNamesInitializatorTool.createScenarioEvents();
    const scenariosTool = new ScenariosTool(
      project.projectData.scenarios,
      orchestrator,
      workersEventEmitter,
      bundle.workerEvents,
      bundle.workerErrorEvents,
      bundle.inputWorkers,
      scenarioEventEmitter,
      scenarioEventNames,
    );

    return new ApiEntryCompiledModeTool({
      project,
      statusEventEmitter,
      debugEventEmitter,
      controlEventEmitter,
      scenarioEventEmitter,
      workersEventEmitter,
      orchestrator,
      scenariosTool,
      controlService,
      workers: bundle.workers,
      frontendEmitters: bundle.frontendEmitters,
      controlEventNames: controlServiceEvents,
      messageQueueEventNames: messageQueueEvents,
      orchestratorEventNames: orchestratorEvents,
      scenarioEventNames,
    });
  }
}
