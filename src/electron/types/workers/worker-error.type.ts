import { AppError } from "../../classes/app-error/app-error.class";
import { IWorkerEventBaseInfo } from "./worker-event-base-info.type";

export interface IWorkerError extends IWorkerEventBaseInfo {
    error: AppError;
}