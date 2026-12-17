import { ControlEmergency } from "../../classes/events/electron/control-emergency.class";
import { ControlWarning } from "../../classes/events/electron/control-warning.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { IQueueWorker } from "../../types/message-queue/queue-worker.type";
import { EControlActionType } from "../../types/services/control/control-action-type.type";
import { EControlActionWhen } from "../../types/services/control/control-action-when.type";
import { IControlAction } from "../../types/services/control/control-action.type";
import { IControlActionRule } from "../../types/services/control/control-action-rule.type";
import { EControlChannel } from "../../types/services/control/control-channel.type";
import { IControlEmergency } from "../../types/services/control/control-emergency.type";
import { EControlSendValueMode } from "../../types/services/control/control-send-value-mode.type";
import { IControlServiceConfig } from "../../types/services/control/control-service.type";
import { IControlWarning } from "../../types/services/control/control-warning.type";
import { IControlWatch } from "../../types/services/control/control-watch.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { ControlEventEmitter } from "../event-emitter/control-event-emitter.tool";
import { EventEmitterTool } from "../event-emitter/worker-event-emitter.tool";
import { OrchestratorTool } from "../orchestrator/orchestrator.tool";
import { ControlFilterMatcher } from "./control-filter.matcher";
import { ControlPayloadFactory } from "./control-payload.factory";
import { IBaseWorker } from "../../types/workers/base-worker.type";
import { IBaseBlock } from "../../types/blocks/base-block.type";

export class ControlTool {
  private readonly filterMatcher = new ControlFilterMatcher();
  private readonly payloadFactory = new ControlPayloadFactory();
  private readonly workersById: Map<number, IBaseWorker<IBaseBlock>>;

  constructor(
    readonly config: IControlServiceConfig | null,
    readonly orchestrator: OrchestratorTool,
    readonly workerEventEmitter: EventEmitterTool,
    readonly workerEvents: string[],
    readonly controlEventEmitter: ControlEventEmitter,
    readonly emergencyEventName: string,
    readonly warningEventName: string,
    readonly workers: IBaseWorker<IBaseBlock>[] = [],
  ) {
    this.workersById = new Map(
      workers.map((worker) => [worker.blockConfig.blockId, worker]),
    );
    this.createControlEvents();
    this.createWorkersListeners();
  }

  createControlEvents() {
    this.controlEventEmitter.createEvent(this.emergencyEventName);
    this.controlEventEmitter.createEvent(this.warningEventName);
  }

  createEmergency(
    data: IBaseDataType<EDataTypes, unknown>,
    watch: IControlWatch,
    workerId: number,
    message: string | null,
  ): IControlEmergency {
    return new ControlEmergency(
      data,
      watch.filters,
      watch.rules,
      workerId,
      message,
    );
  }

  createWarning(
    data: IBaseDataType<EDataTypes, unknown>,
    watch: IControlWatch,
    workerId: number,
    message: string | null,
  ): IControlWarning {
    return new ControlWarning(
      data,
      watch.filters,
      watch.rules,
      workerId,
      message,
    );
  }

  createWorkersListeners() {
    this.workerEvents.forEach((eventName) => {
      this.workerEventEmitter.onWorkerEvent(
        eventName,
        async (data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>) => {
          await this.handleWorkerData(data);
        },
      );
    });
  }

  private async handleWorkerData(
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ): Promise<void> {
    const watches = this.watchesFor(data);
    let hadEmergency = false;
    let shouldStopApp = false;

    for (const watch of watches) {
      const matched = this.filterMatcher.match(data.data, watch.filters);
      const outcome = await this.applyWatch(watch, data, matched);
      hadEmergency = hadEmergency || outcome.hadEmergency;
      shouldStopApp = shouldStopApp || outcome.shouldStopApp;
    }

    if (shouldStopApp) {
      this.stopAllWorkers();
      return;
    }
    if (hadEmergency) {
      return;
    }
    await this.orchestrator.sendData(data);
  }

  private watchesFor(
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ): IControlWatch[] {
    return (this.config?.watches ?? []).filter(
      (watch) =>
        watch.blockId === data.blockId &&
        watch.channel === EControlChannel.OUTPUT &&
        watch.dataType === data.data.dataType,
    );
  }

  private async applyWatch(
    watch: IControlWatch,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
    matched: boolean,
  ): Promise<{ hadEmergency: boolean; shouldStopApp: boolean }> {
    let hadEmergency = false;
    let shouldStopApp = false;
    for (const rule of watch.rules ?? []) {
      if (!this.ruleApplies(rule, matched)) {
        continue;
      }
      for (const action of rule.actions ?? []) {
        const result = await this.executeAction(action, watch, data);
        hadEmergency = hadEmergency || result.hadEmergency;
        shouldStopApp = shouldStopApp || result.shouldStopApp;
      }
    }
    return { hadEmergency, shouldStopApp };
  }

  private ruleApplies(rule: IControlActionRule, matched: boolean): boolean {
    return rule.when === EControlActionWhen.MATCH ? matched : !matched;
  }

  private async executeAction(
    action: IControlAction,
    watch: IControlWatch,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ): Promise<{ hadEmergency: boolean; shouldStopApp: boolean }> {
    switch (action.type) {
      case EControlActionType.EXTREME_MESSAGE:
        this.controlEventEmitter.emit(
          this.emergencyEventName,
          this.createEmergency(data.data, watch, data.blockId, action.message),
        );
        return { hadEmergency: true, shouldStopApp: false };
      case EControlActionType.WARNING:
        this.controlEventEmitter.emit(
          this.warningEventName,
          this.createWarning(data.data, watch, data.blockId, action.message),
        );
        return { hadEmergency: false, shouldStopApp: false };
      case EControlActionType.SEND_TO_BLOCK:
        await this.sendToBlock(action, data);
        return { hadEmergency: false, shouldStopApp: false };
      case EControlActionType.STOP_BLOCKS:
        this.stopWorkers(action.stopBlockIds ?? []);
        return { hadEmergency: false, shouldStopApp: false };
      case EControlActionType.STOP_APP:
        return { hadEmergency: true, shouldStopApp: true };
      default:
        return { hadEmergency: false, shouldStopApp: false };
    }
  }

  private async sendToBlock(
    action: IControlAction,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ): Promise<void> {
    const send = action.sendToBlock;
    if (!send) {
      return;
    }
    const payload =
      send.valueMode === EControlSendValueMode.CUSTOM
        ? this.payloadFactory.createCustom(
            send.targetDataType,
            send.customValue,
            data.data,
          )
        : data.data;
    await this.orchestrator.forcedSendData(send.targetBlockId, {
      ...data,
      data: payload,
    });
  }

  private stopWorkers(blockIds: number[]): void {
    for (const blockId of blockIds) {
      this.workersById.get(blockId)?.stop();
    }
  }

  private stopAllWorkers(): void {
    for (const worker of this.workersById.values()) {
      worker.stop();
    }
  }
}
