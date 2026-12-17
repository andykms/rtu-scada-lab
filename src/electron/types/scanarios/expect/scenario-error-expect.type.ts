import {
  EScenarioBlockErrorReason,
  EScenarioErrorScope,
  EScenarioGlobalErrorReason,
} from "./scenario-error-reason.type";

/**
 * Expect: an error occurred (in specific blocks or globally).
 */
export interface IScenarioErrorExpect {
  scope: EScenarioErrorScope;
  /** Required when scope is BLOCK. */
  blockIds: number[] | null;
  /** Required when scope is BLOCK. */
  blockReason: EScenarioBlockErrorReason | null;
  /** Required when scope is GLOBAL. */
  globalReason: EScenarioGlobalErrorReason | null;
}
