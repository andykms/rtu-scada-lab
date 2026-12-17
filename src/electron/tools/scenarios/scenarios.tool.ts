import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { AppError } from "../../classes/app-error/app-error.class";
import { ScenarioEvent } from "../../classes/events/frontend/debug/scenario-event.class";
import { OutputWorkerData } from "../../classes/workers/output-worker-data/output-worker-data.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import {
  EScenarioEventType,
  IScenarioEventName,
} from "../../types/events/electron/scenario-event.type";
import { IQueueWorker } from "../../types/message-queue/queue-worker.type";
import { IScenarioAction } from "../../types/scanarios/actions/scenario-action.type";
import { EScenarioActionType } from "../../types/scanarios/scenario-action-type.type";
import {
  IScenarioActionResult,
  IScenarioRunResult,
  IScenarioStepResult,
} from "../../types/scanarios/scenario-run-result.type";
import { IScenarioStep } from "../../types/scanarios/scenario-step.type";
import { IScenario } from "../../types/scanarios/scenario.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { IWorkerError } from "../../types/workers/worker-error.type";
import { ScenarioEventEmitter } from "../event-emitter/scenario-event-emitter.tool";
import { EventEmitterTool } from "../event-emitter/worker-event-emitter.tool";
import { OrchestratorTool } from "../orchestrator/orchestrator.tool";
import {
  describeScenarioAction,
  observeActual,
} from "./scenario-action-meta.util";
import { ScenarioExpectMatcher } from "./scenario-expect.matcher";
import { ScenarioPayloadFactory } from "./scenario-payload.factory";
import { ScenarioRunSession } from "./scenario-run.session";

const EXPECT_TIMEOUT_MS = 15_000;

export class ScenariosTool {
  private readonly scenariosById: Map<number, IScenario>;
  private readonly workersById: Map<number, IQueueWorker>;
  private readonly payloadFactory = new ScenarioPayloadFactory();
  private readonly expectMatcher: ScenarioExpectMatcher;
  private readonly activeSessions = new Set<ScenarioRunSession>();
  private readonly runningIds = new Set<number>();

  constructor(
    readonly scenarios: IScenario[],
    readonly orchestrator: OrchestratorTool,
    readonly workerEventEmitter: EventEmitterTool,
    readonly workerEvents: string[],
    readonly workerErrorEvents: string[] = [],
    readonly workers: IQueueWorker[] = [],
    readonly scenarioEventEmitter: ScenarioEventEmitter,
    readonly scenarioEventNames: IScenarioEventName,
  ) {
    this.scenariosById = new Map(
      scenarios.map((scenario) => [scenario.scenarioId, scenario]),
    );
    this.workersById = new Map(
      workers.map((worker) => [worker.blockConfig.blockId, worker]),
    );
    this.expectMatcher = new ScenarioExpectMatcher(workers);
    this.scenarioEventEmitter.createEvent(scenarioEventNames.startEventName);
    this.scenarioEventEmitter.createEvent(scenarioEventNames.actionEventName);
    this.scenarioEventEmitter.createEvent(scenarioEventNames.endEventName);
    this.createWorkersListeners();
  }

  async start(scenarioId: number): Promise<IScenarioRunResult> {
    const scenario = this.scenariosById.get(scenarioId);
    if (!scenario) {
      throw new AppError(
        `Scenario ${scenarioId} is not found`,
        EAppErrorCodes.NotFoundBlockId,
      );
    }
    if (this.runningIds.has(scenarioId)) {
      throw new AppError(
        `Scenario ${scenarioId} is already running`,
        EAppErrorCodes.AppRuntime,
      );
    }

    const session = new ScenarioRunSession();
    const mocks: number[] = [];
    const startedAt = Date.now();
    const stepResults: IScenarioStepResult[] = [];
    this.runningIds.add(scenarioId);
    this.activeSessions.add(session);

    this.emit(
      this.scenarioEventNames.startEventName,
      new ScenarioEvent(
        EScenarioEventType.SCENARIO_START,
        scenario.scenarioId,
        scenario.scenarioName,
      ),
    );

    try {
      for (let stepIndex = 0; stepIndex < (scenario.steps ?? []).length; stepIndex++) {
        const step = scenario.steps[stepIndex];
        const stepResult = await this.runStep(
          scenario,
          step,
          stepIndex,
          session,
          mocks,
        );
        stepResults.push(stepResult);
      }
    } finally {
      this.clearMocks(mocks);
      this.activeSessions.delete(session);
      this.runningIds.delete(scenarioId);
    }

    const result: IScenarioRunResult = {
      scenarioId: scenario.scenarioId,
      scenarioName: scenario.scenarioName,
      passed: stepResults.every((step) => step.passed),
      startedAt,
      finishedAt: Date.now(),
      steps: stepResults,
    };

    this.emit(
      this.scenarioEventNames.endEventName,
      new ScenarioEvent(
        EScenarioEventType.SCENARIO_END,
        scenario.scenarioId,
        scenario.scenarioName,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        result.passed,
        result,
      ),
    );

    return result;
  }

  private createWorkersListeners(): void {
    // Outputs: block produced/emitted data (producer side).
    this.workerEvents.forEach((eventName) => {
      this.workerEventEmitter.onWorkerEvent(
        eventName,
        (data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>) => {
          this.activeSessions.forEach((session) => session.pushReceived(data));
        },
      );
    });
    this.workerErrorEvents.forEach((eventName) => {
      this.workerEventEmitter.onWorkerErrorEvent(eventName, (error: IWorkerError) => {
        this.activeSessions.forEach((session) => session.pushError(error));
      });
    });
    this.orchestrator.messageQueue.onInputDelivered((blockId, input) => {
      const worker = this.workersById.get(blockId);
      const received: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>> = {
        blockId,
        blockName: worker?.blockConfig.blockName ?? `block-${blockId}`,
        timestamp: new Date(),
        data: input.data,
      };
      this.activeSessions.forEach((session) => session.pushReceived(received));
    });
  }

  private async runStep(
    scenario: IScenario,
    step: IScenarioStep,
    stepIndex: number,
    session: ScenarioRunSession,
    mocks: number[],
  ): Promise<IScenarioStepResult> {
    const actions = step.actions ?? [];
    const actionResults = await Promise.all(
      actions.map((action, actionIndex) =>
        this.runAction(scenario, action, stepIndex, actionIndex, session, mocks),
      ),
    );
    return {
      stepIndex,
      passed: actionResults.every((item) => item.passed),
      actions: actionResults,
    };
  }

  private async runAction(
    scenario: IScenario,
    action: IScenarioAction,
    stepIndex: number,
    actionIndex: number,
    session: ScenarioRunSession,
    mocks: number[],
  ): Promise<IScenarioActionResult> {
    const meta = describeScenarioAction(action);
    let passed = true;
    let message: string | null = null;

    try {
      switch (action.actionType) {
        case EScenarioActionType.SEND_DATA_TO_BLOCK:
          await this.sendDataToBlock(action);
          break;
        case EScenarioActionType.SIMULATE_DATA_FROM_BLOCK:
          await this.simulateDataFromBlock(action);
          break;
        case EScenarioActionType.MOCK_BLOCK:
          this.mockBlock(action, mocks);
          break;
        case EScenarioActionType.EXPECT: {
          const ok = await this.expect(action, session);
          passed = ok;
          if (!ok) {
            message = `EXPECT timed out after ${EXPECT_TIMEOUT_MS} ms or condition not met`;
          }
          break;
        }
        case EScenarioActionType.WAIT:
          await this.wait(action.wait?.delayMs ?? 0);
          break;
        case EScenarioActionType.DISABLE_BLOCKS:
          this.setBlocksEnabled(action.disableBlocks?.blockIds ?? [], false);
          break;
        case EScenarioActionType.ENABLE_BLOCKS:
          this.setBlocksEnabled(action.enableBlocks?.blockIds ?? [], true);
          break;
        default:
          break;
      }
    } catch (err) {
      passed = false;
      message = err instanceof Error ? err.message : String(err);
    }

    const actual = observeActual(action, session, meta);
    const result: IScenarioActionResult = {
      actionIndex,
      actionType: action.actionType,
      passed,
      blockId: meta.blockId,
      expectedValue: meta.expectedValue,
      actualValue: actual.actualValue,
      expectedDataType: meta.expectedDataType,
      actualDataType: actual.actualDataType,
      message,
    };

    this.emit(
      this.scenarioEventNames.actionEventName,
      new ScenarioEvent(
        EScenarioEventType.ACTION_EXECUTE,
        scenario.scenarioId,
        scenario.scenarioName,
        stepIndex,
        actionIndex,
        action.actionType,
        result.blockId,
        result.expectedValue,
        result.actualValue,
        result.expectedDataType,
        result.actualDataType,
        result.passed,
        null,
      ),
    );

    return result;
  }

  private async sendDataToBlock(action: IScenarioAction): Promise<void> {
    const body = action.sendDataToBlock;
    if (!body) {
      return;
    }
    await this.orchestrator.forcedSendData(
      body.blockId,
      this.createOutput(body.blockId, this.payloadFactory.create(body.payload)),
    );
  }

  private async simulateDataFromBlock(action: IScenarioAction): Promise<void> {
    const body = action.simulateDataFromBlock;
    if (!body) {
      return;
    }
    await this.orchestrator.sendData(
      this.createOutput(body.blockId, this.payloadFactory.create(body.payload)),
    );
  }

  private mockBlock(action: IScenarioAction, mocks: number[]): void {
    const body = action.mockBlock;
    if (!body) {
      return;
    }
    this.workerEventEmitter.setOutputMock(
      body.blockId,
      this.payloadFactory.create(body.payload),
    );
    mocks.push(body.blockId);
  }

  private async expect(
    action: IScenarioAction,
    session: ScenarioRunSession,
  ): Promise<boolean> {
    const body = action.expect;
    if (!body) {
      return true;
    }
    return session.waitUntil(
      () => this.expectMatcher.match(body, session),
      EXPECT_TIMEOUT_MS,
    );
  }

  private wait(delayMs: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, Math.max(0, delayMs));
    });
  }

  private setBlocksEnabled(blockIds: number[], enabled: boolean): void {
    for (const blockId of blockIds) {
      const worker = this.workersById.get(blockId);
      if (!worker) {
        continue;
      }
      if (enabled) {
        worker.continue();
      } else {
        worker.stop();
      }
    }
  }

  private createOutput(
    blockId: number,
    data: IBaseDataType<EDataTypes, unknown>,
  ): IOutputWorkerData<IBaseDataType<EDataTypes, unknown>> {
    const worker = this.workersById.get(blockId);
    if (worker) {
      return new OutputWorkerData(worker.blockConfig, data);
    }
    return {
      blockId,
      blockName: `block-${blockId}`,
      timestamp: new Date(),
      data,
    };
  }

  private clearMocks(blockIds: number[]): void {
    for (const blockId of blockIds) {
      this.workerEventEmitter.clearOutputMock(blockId);
    }
  }

  private emit(eventName: string, event: ScenarioEvent): void {
    this.scenarioEventEmitter.emit(eventName, event);
  }
}
