import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IIndicatorsEvent extends IWorkerEventBaseInfo {
    type: EIndicatorsEventType;
    value: string;
}

export enum EIndicatorsEventType {
    GET_VALUE = "get_value"
}

export interface IIndicatorsEventName extends IEventName<EIndicatorsEventType> {}
