import { AppError } from "../../../classes/app-error/app-error.class";
import { EDataTypes } from "../../data-types/base-data-type.type";
import { IInputWorkerData } from "../../workers/input-data-worker.type";

export interface IDebugEvent {
    type: EDebugEventType;
    timestamp: Date;
    error?: AppError;
    message?: string;
    data?: IInputWorkerData<EDataTypes>
}

export enum EDebugEventType {
    ERROR = "error",
    MESSAGE_QUEUE_GIVE = "message_queue_give",
    MESSAGE_QUEUE_SEND = "message_queue_send",
    ORCHESTRATOR_GIVE = "orchestrator_give",
    ORCHESTRATOR_SEND = "orchestrator_send"
}