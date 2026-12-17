import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { AppError } from "../../classes/app-error/app-error.class";
import { DebugEvent } from "../../classes/events/electron/debug-event.class";
import { FORCED_SEND_BLOCK_ID } from "../../consts/tools/orchestrator/orchestrator.const";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { EDebugEventType } from "../../types/events/electron/debug-event.type";
import { IInputWorkerData } from "../../types/workers/input-data-worker.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { DebugEventEmitter } from "../event-emitter/debug-event-emitter.tool";
import { MessageQueueTool } from "../message-queue/message-queue.tool";

export class OrchestratorTool {
  constructor(
    readonly workersEdges: { [key in number]: number[] },
    readonly messageQueue: MessageQueueTool,
    readonly debugEventEmitter: DebugEventEmitter,
    readonly errorEventName: string,
    readonly sendEventName: string,
    readonly giveEventName: string,
  ) {
    this.createDebugEvents();
  }

  createDebugEvents() {
    this.debugEventEmitter.createEvent(this.errorEventName);
    this.debugEventEmitter.createEvent(this.sendEventName);
    this.debugEventEmitter.createEvent(this.giveEventName);
  }

  async sendData(
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ) {
    const fromBlockId = data.blockId;
    this.emitDebugGiveData(fromBlockId, data);
    const toWorkers = this.workersEdges[fromBlockId] ?? [];
    const payload: IInputWorkerData<EDataTypes> = {
      data: data.data,
      initiatorId: fromBlockId,
    };
    const promises = toWorkers.map((toBlockId) =>
      this.messageQueue.addMessage(toBlockId, payload),
    );
    await Promise.race(promises)
      .catch((err) => {
        this.emitDebugErrorSendToQueue(err, fromBlockId, toWorkers, payload);
      })
      .finally(() => {
        this.emitDebugSendData(fromBlockId, data);
      });
  }

  async forcedSendData(
    toBlockId: number,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ) {
    await this.messageQueue.addMessage(toBlockId, {
      data: data.data,
      initiatorId: FORCED_SEND_BLOCK_ID,
    });
  }

  private emitDebugErrorSendToQueue(
    err: unknown,
    fromBlockId: number,
    toBlocks: number[],
    data: IInputWorkerData<EDataTypes>,
  ) {
    this.debugEventEmitter.emit(
      this.errorEventName,
      new DebugEvent(
        EDebugEventType.ERROR,
        new AppError(
          `Get error when send message to queue, block initiator: ${fromBlockId}, blocks recipients: ${toBlocks}, error: ${err}`,
          EAppErrorCodes.AppRuntime,
        ),
        undefined,
        data,
      ),
    );
  }

  private emitDebugGiveData(
    fromBlockId: number,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ) {
    this.debugEventEmitter.emit(
      this.giveEventName,
      new DebugEvent(
        EDebugEventType.ORCHESTRATOR_GIVE,
        undefined,
        `Orchestrator give data from block ${fromBlockId} to message queue`,
        { data: data.data, initiatorId: fromBlockId },
      ),
    );
  }

  private emitDebugSendData(
    fromBlockId: number,
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ) {
    this.debugEventEmitter.emit(
      this.sendEventName,
      new DebugEvent(
        EDebugEventType.ORCHESTRATOR_SEND,
        undefined,
        `Orchestrator send data from block ${fromBlockId} to message queue`,
        { data: data.data, initiatorId: fromBlockId },
      ),
    );
  }
}
