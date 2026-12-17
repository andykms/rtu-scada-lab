import { EDatabaseVariants } from "../../../blocks/network-blocks/database/database.variants";
import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IDatabaseEvent extends IWorkerEventBaseInfo {
    type: EDatabaseEventType,
    dbType: EDatabaseVariants,
    data: string
}

export enum EDatabaseEventType {
    CONNECT_TO_DB = "connect_to_db",
    NOT_CONNECT_TO_DB = "not_connect_to_db",
    DISCONNECT_FROM_DB = "disconnect_from_db",
    SEND_REQUEST = "send_request",
    GET_RESPONSE = "get_response"
}

export interface IDatabaseEventName extends IEventName<EDatabaseEventType> {}