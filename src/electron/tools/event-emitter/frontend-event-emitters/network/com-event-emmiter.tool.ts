import { IComEvent } from "../../../../types/events/frontend/network/com-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendComEventEmmiterTool extends BaseEventEmmiterTool<IComEvent> {}
