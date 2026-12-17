import { EDataTypes } from "../../data-types/base-data-type.type";
import { EScenarioActionType } from "../../scanarios/scenario-action-type.type";
import { IScenarioRunResult } from "../../scanarios/scenario-run-result.type";

/** Live scenario progress events pushed to the frontend. */
export enum EScenarioEventType {
  SCENARIO_START = "scenario_start",
  ACTION_EXECUTE = "action_execute",
  SCENARIO_END = "scenario_end",
}

/**
 * One scenario progress event (start / action / end).
 * Numeric indexes are 0-based.
 */
export interface IScenarioEvent {
  type: EScenarioEventType;
  timestamp: Date;
  scenarioId: number;
  scenarioName: string;
  /** Step index; null for scenario-level events without a step. */
  stepIndex: number | null;
  /** Action index within the step; null for scenario-level events. */
  actionIndex: number | null;
  actionType: EScenarioActionType | null;
  blockId: number | null;
  expectedValue: string | null;
  actualValue: string | null;
  expectedDataType: EDataTypes | null;
  actualDataType: EDataTypes | null;
  /**
   * Action/scenario outcome.
   * `null` on SCENARIO_START; set on ACTION_EXECUTE and SCENARIO_END.
   */
  passed: boolean | null;
  /** Full run tree; set on SCENARIO_END. */
  result: IScenarioRunResult | null;
}

export interface IScenarioEventName {
  startEventName: string;
  actionEventName: string;
  endEventName: string;
}
