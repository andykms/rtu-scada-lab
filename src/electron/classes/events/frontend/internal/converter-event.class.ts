import {
    EConverterEventType,
    IConverterEvent,
} from "../../../../types/events/frontend/internal/converter-event.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class ConverterEvent implements IConverterEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EConverterEventType,
        public inputDataType: EDataTypes,
        public outputDataType: EDataTypes | null,
        public value: string,
        public timestamp: Date,
        public message?: string,
    ) {}
}
