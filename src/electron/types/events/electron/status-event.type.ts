import { IBaseBlock } from "../../blocks/base-block.type";
import { EWorkerStatus } from "../../workers/worker-statuses.type";

export interface IStatusEvent {
    status: EWorkerStatus;
    blockConfig: IBaseBlock;
}