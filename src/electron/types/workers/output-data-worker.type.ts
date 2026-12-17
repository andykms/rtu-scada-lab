import { EDataTypes, IBaseDataType } from "../data-types/base-data-type.type";
import { IWorkerEventBaseInfo } from "./worker-event-base-info.type";

export interface IOutputWorker<T extends IBaseDataType<any, any>> {
  output: () => IOutputWorkerData<T>;
}

export interface IOutputWorkerData<T extends IBaseDataType<any, any>> extends IWorkerEventBaseInfo {
  data: T;
}
