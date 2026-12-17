import {
    EGraphsEventType,
    IGraphsEvent,
} from "../../../../types/events/frontend/internal/graphs-event.type";

export class GraphsEvent implements IGraphsEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EGraphsEventType,
        public sourceBlockId: number,
        public value: string,
        public timestamp: Date,
    ) {}
}
