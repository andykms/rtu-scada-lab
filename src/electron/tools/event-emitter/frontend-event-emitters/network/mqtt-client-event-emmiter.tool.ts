import { IMqttClientEvent } from "../../../../types/events/frontend/network/mqtt-client-event.type";
import { BaseEventEmmiterTool } from "../../base-event-emitter.tool";

export class FrontendMqttClientEventEmmiterTool extends BaseEventEmmiterTool<IMqttClientEvent> {}
