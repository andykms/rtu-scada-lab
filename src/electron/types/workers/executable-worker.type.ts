import { IBaseBlock } from "../blocks/base-block.type";
import { EWorkerStatus } from "./worker-statuses.type";

export interface IExecutableWorker {
  readonly blockConfig: IBaseBlock;
  status: EWorkerStatus;
  execute(): void | Promise<void>;
}
