import { IScenarioEvent } from "../../types/events/electron/scenario-event.type";
import { BaseEventEmmiterTool } from "./base-event-emitter.tool";

export class ScenarioEventEmitter extends BaseEventEmmiterTool<IScenarioEvent> {}
