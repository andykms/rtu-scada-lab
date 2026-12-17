import { IScenarioStep } from "./scenario-step.type";

/**
 * Test / runtime scenario.
 * `scenarioName` must be unique among scenarios in the project.
 * Scenarios are listed in the open project (not scene nodes).
 */
export interface IScenario {
  scenarioId: number;
  scenarioName: string;
  /** Run this scenario when the compiled app starts. */
  runOnAppStart: boolean;
  /** Allow the user to start this scenario manually. */
  userCanInitiate: boolean;
  /** Steps execute sequentially; actions within a step run in parallel. */
  steps: IScenarioStep[];
}
