import { IInteractionEvent } from "../../../../types/events/frontend/internal/interaction-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendInteractionEventEmmiterTool extends BaseEventEmmiterTool<IInteractionEvent> {}
