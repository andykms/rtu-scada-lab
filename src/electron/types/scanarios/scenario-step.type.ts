import { IScenarioAction } from "./actions/scenario-action.type";

/**
 * One scenario step.
 * All `actions` in the step run simultaneously.
 */
export interface IScenarioStep {
  actions: IScenarioAction[];
}
