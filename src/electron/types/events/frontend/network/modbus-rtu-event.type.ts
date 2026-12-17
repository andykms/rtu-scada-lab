import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IModbusRtuEvent extends IWorkerEventBaseInfo {
    type: EModbusRtuEventType,
    comPort: string,
    speed: number,
    command: string | null;
    message?: string;
}

export enum EModbusRtuEventType {
    CONNECT_TO_DEVICE = "connect_to_device",
    NOT_CONNECT_TO_DEVICE = "not_connect_to_device",
    DISCONNECT_FROM_DEVICE = "disconnect_from_device",
    GET_MESSAGE = "get_message",
    SEND_MESSAGE = "send_message"
}

export interface IModbusRtuEventName extends IEventName<EModbusRtuEventType> {}