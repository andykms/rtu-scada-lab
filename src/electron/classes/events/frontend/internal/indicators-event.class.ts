import {
    EIndicatorsEventType,
    IIndicatorsEvent,
} from "../../../../types/events/frontend/internal/indicators-event.type";

export class IndicatorsEvent implements IIndicatorsEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EIndicatorsEventType,
        public value: string,
        public timestamp: Date,
    ) {}
}
