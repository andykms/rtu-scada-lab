import {
    EInteractionEventType,
    IInteractionEvent,
} from "../../../../types/events/frontend/internal/interaction-event.type";

export class InteractionEvent implements IInteractionEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EInteractionEventType,
        public value: string,
        public timestamp: Date,
    ) {}
}
