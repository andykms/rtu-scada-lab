import { IBaseBlock } from "../blocks/base-block.type";
import { EDataTypes } from "../data-types/base-data-type.type";
import { IBaseWorker } from "../workers/base-worker.type";
import { IInputWorker } from "../workers/input-data-worker.type";

export interface IQueueWorker extends IBaseWorker<IBaseBlock>, IInputWorker<EDataTypes> {}