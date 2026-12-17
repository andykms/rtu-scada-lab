import { IBaseBlock } from "../../../types/blocks/base-block.type";
import { IBaseDataType } from "../../../types/data-types/base-data-type.type";
import { IOutputWorkerData } from "../../../types/workers/output-data-worker.type";

export class OutputWorkerData<T extends IBaseDataType<any, any>> implements IOutputWorkerData<T> {
    readonly blockId: number;
    readonly blockName: string;
    readonly timestamp: Date;
    readonly data: T;

    constructor(blockConfig: IBaseBlock, data: T) {
        this.blockId = blockConfig.blockId;
        this.blockName = blockConfig.blockName;
        this.timestamp = new Date();
        this.data = data;
    }
}