import { EDataTypes } from "../../../types/data-types/base-data-type.type";
import { EDebugEventType, IDebugEvent } from "../../../types/events/electron/debug-event.type";
import { IInputWorkerData } from "../../../types/workers/input-data-worker.type";
import { AppError } from "../../app-error/app-error.class";

export class DebugEvent implements IDebugEvent {
    readonly timestamp: Date;
    constructor(
        readonly type: EDebugEventType,
        readonly error?: AppError,
        readonly message?: string,
        readonly data?: IInputWorkerData<EDataTypes>
    ) {
        this.timestamp = new Date();
    }
}