import { IConverterEvent } from "../../../../types/events/frontend/internal/converter-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendConverterEventEmmiterTool extends BaseEventEmmiterTool<IConverterEvent> {}
