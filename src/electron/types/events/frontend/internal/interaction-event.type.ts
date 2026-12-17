import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IInteractionEvent extends IWorkerEventBaseInfo {
    type: EInteractionEventType;
    /** Строковое представление значения: для кнопки — `"click"`, для координат — `"x;y"`. */
    value: string;
}

export enum EInteractionEventType {
    CLICK = "click",
    INPUT_STRING = "input_string",
    INPUT_NUMBER = "input_number",
    TOGGLE = "toggle",
    POSITION_CHANGED = "position_changed",
    GET_FEEDBACK = "get_feedback"
}

export interface IInteractionEventName extends IEventName<EInteractionEventType> {}
