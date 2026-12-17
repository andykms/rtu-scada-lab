import { EDatabaseEventType, IDatabaseEvent } from "../../../../types/events/frontend/network/database-event.type";
import { EDatabaseVariants } from "../../../../types/blocks/network-blocks/database/database.variants";

export class DatabaseEvent implements IDatabaseEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EDatabaseEventType,
        public dbType: EDatabaseVariants,
        public data: string,
        public timestamp: Date
    ) {}
}
