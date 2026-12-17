import { IBaseBlock } from "../../../types/blocks/base-block.type";
import { IWorkerError } from "../../../types/workers/worker-error.type";
import { AppError } from "../../app-error/app-error.class";

export class ErrorWorkerData implements IWorkerError {
    readonly blockId: number;
    readonly blockName: string;
    readonly timestamp: Date;

    constructor(readonly error: AppError, blockConfig: IBaseBlock) {
        this.blockId = blockConfig.blockId;
        this.blockName = blockConfig.blockName;
        this.timestamp = new Date();
    }
}