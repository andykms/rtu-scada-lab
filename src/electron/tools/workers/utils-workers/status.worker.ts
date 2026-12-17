import { StatusEvent } from "../../../classes/events/electron/status-event.class";
import { IBaseBlock } from "../../../types/blocks/base-block.type";
import { EWorkerStatus } from "../../../types/workers/worker-statuses.type";
import { StatusEventEmitter } from "../../event-emitter/status-event-emitter.tool";

export abstract class ACStatusWorker<T extends IBaseBlock> {
  status = EWorkerStatus.CRASH;
  prevStatus = EWorkerStatus.CRASH;

  constructor(
    readonly blockConfig: T,
    readonly statusEventEmmiter: StatusEventEmitter,
  ) {
    this.statusEventEmmiter.createEvent(
      this.statusEventEmmiter.eventNameByBlockConfig(this.blockConfig),
    );
  }

  protected setStopStatus() {
    this.savePrevStatus();
    this.status = EWorkerStatus.STOPPED;
    this.emitStatus();
  }

  protected setReadyStatus() {
    this.savePrevStatus();
    this.status = EWorkerStatus.READY;
    this.emitStatus();
  }

  protected setProcessesStatus() {
    this.savePrevStatus();
    this.status = EWorkerStatus.PROCESSES;
    this.emitStatus();
  }

  protected setCrashStatus() {
    this.savePrevStatus();
    this.status = EWorkerStatus.CRASH;
    this.emitStatus();
  }

  protected setInitializeStatus() {
    this.savePrevStatus();
    this.status = EWorkerStatus.INITIALIZES;
    this.emitStatus();
  }

  private savePrevStatus() {
    this.prevStatus = this.status;
  }

  private emitStatus(status?: EWorkerStatus) {
    this.statusEventEmmiter.emit(
      this.statusEventEmmiter.eventNameByBlockConfig(this.blockConfig),
      new StatusEvent(status ?? this.status, this.blockConfig),
    );
  }
}
