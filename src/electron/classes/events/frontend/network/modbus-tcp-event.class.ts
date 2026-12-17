import { EModbusTcpEventType, IModbusTcpEvent } from "../../../../types/events/frontend/network/modbus-tcp-event.type";

export class ModbusTcpEvent implements IModbusTcpEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EModbusTcpEventType,
        public host: string,
        public port: number,
        public command: string | null,
        public timestamp: Date,
        public message?: string
    ) {}
}
