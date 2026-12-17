import { ETcpClientEventType, ITcpClientEvent } from "../../../../types/events/frontend/network/tcp-client-event.type";

export class TcpClientEvent implements ITcpClientEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: ETcpClientEventType,
        public connectionId: number,
        public host: string,
        public port: number,
        public timestamp: Date,
        public message?: string
    ) {}
}
