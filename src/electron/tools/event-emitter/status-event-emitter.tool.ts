import { IBaseBlock } from "../../types/blocks/base-block.type";
import { IStatusEvent } from "../../types/events/electron/status-event.type";
import { BaseEventEmmiterTool } from "./base-event-emitter.tool";

export class StatusEventEmitter extends BaseEventEmmiterTool<IStatusEvent> {
    eventNameByBlockConfig(blockConfig: IBaseBlock) {
        return `${blockConfig.blockId}_${blockConfig.blockName}`
    }
}
