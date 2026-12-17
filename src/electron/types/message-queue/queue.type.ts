import { EDataTypes, IBaseDataType } from "../data-types/base-data-type.type";
import { IInputWorkerData } from "../workers/input-data-worker.type";
import { EWorkerStatus } from "../workers/worker-statuses.type";
import { IQueueList } from "./queue-list.type";
import { IQueueWorker } from "./queue-worker.type";

export type TQueue = {
  [key in number]: {
    queue: IQueueList<IInputWorkerData<EDataTypes>>;
    worker: IQueueWorker;
    lastStatus: EWorkerStatus
  };
};
