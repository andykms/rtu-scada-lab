import { IHttpClientEvent } from "../../../../types/events/frontend/network/http-client-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendHttpClientEventEmmiterTool extends BaseEventEmmiterTool<IHttpClientEvent> {}
