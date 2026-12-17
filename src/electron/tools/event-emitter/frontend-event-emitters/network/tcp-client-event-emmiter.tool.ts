import { ITcpClientEvent } from "../../../../types/events/frontend/network/tcp-client-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendTcpClientEventEmmiterTool extends BaseEventEmmiterTool<ITcpClientEvent> {}
