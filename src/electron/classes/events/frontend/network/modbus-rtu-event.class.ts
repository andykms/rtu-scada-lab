import { EModbusRtuEventType, IModbusRtuEvent } from "../../../../types/events/frontend/network/modbus-rtu-event.type";

export class ModbusRtuEvent implements IModbusRtuEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EModbusRtuEventType,
        public comPort: string,
        public speed: number,
        public command: string | null,
        public timestamp: Date,
        public message?: string
    ) {}
}
