import { IDebugEvent } from "../../types/events/electron/debug-event.type";
import { BaseEventEmmiterTool } from "./base-event-emitter.tool";

export class DebugEventEmitter extends BaseEventEmmiterTool<IDebugEvent> {}