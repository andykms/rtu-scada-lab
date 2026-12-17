import { ITimeRequestSettings } from "../../types/blocks/network-blocks/non-realtime-network-block.type";
import { IExecutableWorker } from "../../types/workers/executable-worker.type";
import { EWorkerStatus } from "../../types/workers/worker-statuses.type";

interface ITimerEntry {
  worker: IExecutableWorker;
  periodMs: number;
  countRequest: number | null;
  executedCount: number;
  timer: ReturnType<typeof setInterval> | null;
}

export class TimersTool {
  private static instance: TimersTool | null = null;
  private readonly entries = new Map<number, ITimerEntry>();

  private constructor() {}

  static getInstance(): TimersTool {
    if (!TimersTool.instance) {
      TimersTool.instance = new TimersTool();
    }
    return TimersTool.instance;
  }

  register(worker: IExecutableWorker, settings: ITimeRequestSettings): void {
    const periodMs = settings.period;
    if (periodMs == null || periodMs < 1) {
      return;
    }
    this.unregister(worker.blockConfig.blockId);
    const entry: ITimerEntry = {
      worker,
      periodMs,
      countRequest: settings.countRequest,
      executedCount: 0,
      timer: null,
    };
    this.entries.set(worker.blockConfig.blockId, entry);
    this.tick(entry);
    if (this.entries.has(worker.blockConfig.blockId)) {
      entry.timer = setInterval(() => this.tick(entry), periodMs);
    }
  }

  unregister(blockId: number): void {
    const entry = this.entries.get(blockId);
    if (!entry) {
      return;
    }
    this.clearTimer(entry);
    this.entries.delete(blockId);
  }

  pause(blockId: number): void {
    const entry = this.entries.get(blockId);
    if (!entry) {
      return;
    }
    this.clearTimer(entry);
  }

  resume(blockId: number): void {
    const entry = this.entries.get(blockId);
    if (!entry || entry.timer != null) {
      return;
    }
    entry.timer = setInterval(() => this.tick(entry), entry.periodMs);
  }

  clear(): void {
    for (const blockId of [...this.entries.keys()]) {
      this.unregister(blockId);
    }
  }

  private tick(entry: ITimerEntry): void {
    if (entry.worker.status !== EWorkerStatus.READY) {
      return;
    }
    void entry.worker.execute();
    entry.executedCount += 1;
    if (
      entry.countRequest != null &&
      entry.executedCount >= entry.countRequest
    ) {
      this.unregister(entry.worker.blockConfig.blockId);
    }
  }

  private clearTimer(entry: ITimerEntry): void {
    if (entry.timer == null) {
      return;
    }
    clearInterval(entry.timer);
    entry.timer = null;
  }
}
