import { ITcpServerEvent } from "../../../../types/events/frontend/network/tcp-server-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendTcpServerEventEmmiterTool extends BaseEventEmmiterTool<ITcpServerEvent> {}
