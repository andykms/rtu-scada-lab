import { EComEventType, IComEvent } from "../../../../types/events/frontend/network/com-event.type";

export class ComEvent implements IComEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EComEventType,
        public comPort: string,
        public speed: number,
        public data: string,
        public timestamp: Date
    ) {}
}
