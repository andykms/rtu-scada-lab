import { IModbusRtuEvent } from "../../../../types/events/frontend/network/modbus-rtu-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendModbusRtuEventEmmiterTool extends BaseEventEmmiterTool<IModbusRtuEvent> {}
