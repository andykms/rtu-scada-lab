import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface ITcpClientEvent extends IWorkerEventBaseInfo {
    type: ETcpClientEventType,
    connectionId: number,
    host: string,
    port: number,
    timestamp: Date,
    message?: string
}

export enum ETcpClientEventType {
    CONNECT_TO_SERVER = 'connect_to_server',
    NOT_CONNECT_TO_SERVER = "not_connect_to_server",
    DISCONNECT_FROM_SERVER = 'disconnect_from_server',
    GET_MESSAGE = 'get_message',
    SEND_MESSAGE = 'send_message',
}

export interface ITcpClientEventName extends IEventName<ETcpClientEventType> {}
