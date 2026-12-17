import { IDatabaseEvent } from "../../../../types/events/frontend/network/database-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendDatabaseEventEmmiterTool extends BaseEventEmmiterTool<IDatabaseEvent> {}
