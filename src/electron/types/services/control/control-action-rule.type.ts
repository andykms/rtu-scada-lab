import { EControlActionWhen } from "./control-action-when.type";
import { IControlAction } from "./control-action.type";

export interface IControlActionRule {
  when: EControlActionWhen;
  actions: IControlAction[];
}
