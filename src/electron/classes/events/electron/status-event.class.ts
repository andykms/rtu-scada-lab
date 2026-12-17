import { IBaseBlock } from "../../../types/blocks/base-block.type";
import { IStatusEvent } from "../../../types/events/electron/status-event.type";
import { EWorkerStatus } from "../../../types/workers/worker-statuses.type";

export class StatusEvent implements IStatusEvent {
    constructor(
        public status: EWorkerStatus,
        public blockConfig: IBaseBlock 
    ) {}
}