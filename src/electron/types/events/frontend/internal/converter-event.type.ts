import { EDataTypes } from "../../../data-types/base-data-type.type";
import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IConverterEvent extends IWorkerEventBaseInfo {
    type: EConverterEventType;
    inputDataType: EDataTypes;
    outputDataType: EDataTypes | null;
    value: string;
    message?: string;
}

export enum EConverterEventType {
    GET_DATA = "get_data",
    TYPE_CONVERTED = "type_converted",
    VALUE_CONVERTED = "value_converted",
    DATA_FILTERED = "data_filtered",
    TYPE_CONVERT_ERROR = "type_convert_error",
    VALUE_CONVERT_ERROR = "value_convert_error"
}

export interface IConverterEventName extends IEventName<EConverterEventType> {}
