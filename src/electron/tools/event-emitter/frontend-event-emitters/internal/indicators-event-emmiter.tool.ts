import { IIndicatorsEvent } from "../../../../types/events/frontend/internal/indicators-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendIndicatorsEventEmmiterTool extends BaseEventEmmiterTool<IIndicatorsEvent> {}
