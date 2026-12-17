import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IMqttClientEvent extends IWorkerEventBaseInfo {
    type: EMqttEventType,
    host: string,
    port: number,
    clientId: string,
    topic: string,
    message?: string
}

export enum EMqttEventType {
    CONNECT_TO_BROKER = 'connect_to_broker',
    NOT_CONNECT_TO_DEVICE = "not_connect_to_device",
    DISCONNECT_FROM_BROKER = 'disconnect_from_broker',
    GET_MESSAGE = 'get_message',
    SEND_MESSAGE = 'send_message'
}

export interface IMqttClientEventName extends IEventName<EMqttEventType> {}
