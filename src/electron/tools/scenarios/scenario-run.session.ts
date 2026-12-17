import { EDataTypes, IBaseDataType } from "../../types/data-types/base-data-type.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { IWorkerError } from "../../types/workers/worker-error.type";

type TWaiter = () => void;

export class ScenarioRunSession {
  readonly receivedByBlock = new Map<
    number,
    IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>[]
  >();
  readonly errorsByBlock = new Map<number, IWorkerError[]>();
  readonly errors: IWorkerError[] = [];
  private readonly waiters = new Set<TWaiter>();

  pushReceived(
    data: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>,
  ): void {
    const list = this.receivedByBlock.get(data.blockId) ?? [];
    list.push(data);
    this.receivedByBlock.set(data.blockId, list);
    this.notify();
  }

  pushError(error: IWorkerError): void {
    this.errors.push(error);
    const list = this.errorsByBlock.get(error.blockId) ?? [];
    list.push(error);
    this.errorsByBlock.set(error.blockId, list);
    this.notify();
  }

  receivedOf(
    blockId: number,
  ): IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>[] {
    return this.receivedByBlock.get(blockId) ?? [];
  }

  errorsOf(blockId: number): IWorkerError[] {
    return this.errorsByBlock.get(blockId) ?? [];
  }

  /**
   * Resolves `true` when predicate becomes true, or `false` on timeout.
   * Default timeout prevents scenarios from hanging forever (e.g. unmet EXPECT).
   */
  waitUntil(
    predicate: () => boolean,
    timeoutMs = 15_000,
  ): Promise<boolean> {
    if (predicate()) {
      return Promise.resolve(true);
    }
    const timeout = Math.max(0, timeoutMs);
    if (timeout === 0) {
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) {
          return;
        }
        settled = true;
        this.waiters.delete(waiter);
        clearTimeout(timer);
        resolve(ok);
      };
      const waiter = () => {
        if (predicate()) {
          finish(true);
        }
      };
      const timer = setTimeout(() => finish(false), timeout);
      this.waiters.add(waiter);
    });
  }

  private notify(): void {
    for (const waiter of [...this.waiters]) {
      waiter();
    }
  }
}
