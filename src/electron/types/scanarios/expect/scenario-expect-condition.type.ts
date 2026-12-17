import { EScenarioExpectConditionKind } from "./scenario-expect-condition-kind.type";
import { EScenarioLogicalOperator } from "./scenario-logical-operator.type";
import { IScenarioBlockReceivedExpect } from "./scenario-block-received-expect.type";
import { IScenarioErrorExpect } from "./scenario-error-expect.type";

/**
 * One expect condition.
 * `negate` applies logical NOT to this condition.
 * `operatorBefore` links this condition to the previous one (ignored for the first).
 */
export interface IScenarioExpectCondition {
  negate: boolean;
  operatorBefore: EScenarioLogicalOperator | null;
  kind: EScenarioExpectConditionKind;
  blockReceived: IScenarioBlockReceivedExpect | null;
  errorOccurred: IScenarioErrorExpect | null;
}
