import { IScenarioExpectCondition } from "./scenario-expect-condition.type";

/**
 * EXPECT action body: one or more conditions combined with AND/OR.
 */
export interface IScenarioExpectAction {
  conditions: IScenarioExpectCondition[];
}
