import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IGraphsEvent extends IWorkerEventBaseInfo {
    type: EGraphsEventType;
    sourceBlockId: number;
    value: string;
}

export enum EGraphsEventType {
    GET_VALUE = "get_value"
}

export interface IGraphsEventName extends IEventName<EGraphsEventType> {}
