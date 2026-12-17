import { EMqttEventType, IMqttClientEvent } from "../../../../types/events/frontend/network/mqtt-client-event.type";

export class MqttClientEvent implements IMqttClientEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EMqttEventType,
        public host: string,
        public port: number,
        public clientId: string,
        public topic: string,
        public timestamp: Date,
        public message?: string
    ) {}
}
