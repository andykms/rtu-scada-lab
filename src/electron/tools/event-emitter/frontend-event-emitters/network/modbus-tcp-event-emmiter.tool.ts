import { IModbusTcpEvent } from "../../../../types/events/frontend/network/modbus-tcp-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendModbusTcpEventEmmiterTool extends BaseEventEmmiterTool<IModbusTcpEvent> {}
