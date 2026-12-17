import { EDataTypes } from "../data-types/base-data-type.type";
import { EScenarioActionType } from "./scenario-action-type.type";

/**
 * Outcome of one scenario action — mirrors `IScenarioAction` fields
 * needed for UI, plus pass/fail and observed values.
 */
export interface IScenarioActionResult {
  actionIndex: number;
  actionType: EScenarioActionType;
  passed: boolean;
  blockId: number | null;
  expectedValue: string | null;
  actualValue: string | null;
  expectedDataType: EDataTypes | null;
  actualDataType: EDataTypes | null;
  /** Optional human-readable note (timeout, error message, …). */
  message: string | null;
}

/** Outcome of one scenario step (actions ran in parallel). */
export interface IScenarioStepResult {
  stepIndex: number;
  passed: boolean;
  actions: IScenarioActionResult[];
}

/**
 * Full scenario run result — like `IScenario`, but with pass/fail per step/action.
 */
export interface IScenarioRunResult {
  scenarioId: number;
  scenarioName: string;
  passed: boolean;
  startedAt: number;
  finishedAt: number;
  steps: IScenarioStepResult[];
}
