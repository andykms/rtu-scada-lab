import { EDataTypes, IBaseDataType } from "../data-types/base-data-type.type";

export interface IInputWorker<T extends EDataTypes> {
    input: (packageData: IInputWorkerData<T>) => void;
}

export interface IInputWorkerData<T extends EDataTypes> {
    data: IBaseDataType<T, unknown>;
    initiatorId: number;
}