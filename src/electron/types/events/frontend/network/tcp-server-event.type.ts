import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface ITcpServerEvent extends IWorkerEventBaseInfo {
    type: ETcpServerEventType,
    connectionId: number,
    localPort: number,
    remotePort: number,
    localAddress: string,
    remoteAddress: string,
    timestamp: Date,
    message?: string
}

export enum ETcpServerEventType {
    CLIENT_CONNECT = 'client_connect',
    CLIENT_DISCONNECT = 'client_disconnect',
    NOT_CREATE_SERVER = "not_create_server",
    GET_MESSAGE = 'message',
    SEND_MESSAGE = "send_message"
}

export interface ITcpServerEventName extends IEventName<ETcpServerEventType> {}