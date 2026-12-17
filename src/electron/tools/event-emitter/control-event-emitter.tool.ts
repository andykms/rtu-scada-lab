import { IControlEmergency } from "../../types/services/control/control-emergency.type";
import { IControlWarning } from "../../types/services/control/control-warning.type";
import { BaseEventEmmiterTool } from "./base-event-emitter.tool";

export type TControlAlertEvent = IControlEmergency | IControlWarning;

export class ControlEventEmitter extends BaseEventEmmiterTool<TControlAlertEvent> {}
