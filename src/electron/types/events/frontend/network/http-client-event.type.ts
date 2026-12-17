import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IHttpClientEvent extends IWorkerEventBaseInfo {
    type: EHttpClientEventType,
    method: string,
    url: string,
    headers: Record<string, string>,
    body: any
}

export enum EHttpClientEventType {
    RESPONSE = "response",
    REQUEST = "request",
}

export interface IHttpClientEventName extends IEventName<EHttpClientEventType> {}