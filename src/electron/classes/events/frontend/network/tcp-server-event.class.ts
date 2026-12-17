import { ETcpServerEventType, ITcpServerEvent } from "../../../../types/events/frontend/network/tcp-server-event.type";

export class TcpServerEvent implements ITcpServerEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: ETcpServerEventType,
        public connectionId: number,
        public localAddress: string,
        public remoteAddress: string,
        public localPort: number,
        public remotePort: number,
        public timestamp: Date,
        public message?: string
    ) {}
}