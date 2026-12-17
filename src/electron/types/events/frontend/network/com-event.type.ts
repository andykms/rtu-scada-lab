import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IComEvent extends IWorkerEventBaseInfo {
    type: EComEventType,
    comPort: string,
    speed: number,
    data: string
}

export enum EComEventType {
    CONNECT_TO_COM_PORT = "connect_to_com_port",
    NOT_CONNECT_TO_COM_PORT = "not_connect_to_com_port",
    DISCONNECT_FROM_COM_PORT = "disconnect_from_com_port",
    GET_DATA = "get_data",
    SEND_DATA = "send_data"
}

export interface IComEventName extends IEventName<EComEventType> {}