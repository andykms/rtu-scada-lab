import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import {
  EScenarioEventType,
  IScenarioEvent,
} from "../../../../types/events/electron/scenario-event.type";
import { EScenarioActionType } from "../../../../types/scanarios/scenario-action-type.type";
import { IScenarioRunResult } from "../../../../types/scanarios/scenario-run-result.type";

export class ScenarioEvent implements IScenarioEvent {
  readonly timestamp: Date;

  constructor(
    readonly type: EScenarioEventType,
    readonly scenarioId: number,
    readonly scenarioName: string,
    readonly stepIndex: number | null = null,
    readonly actionIndex: number | null = null,
    readonly actionType: EScenarioActionType | null = null,
    readonly blockId: number | null = null,
    readonly expectedValue: string | null = null,
    readonly actualValue: string | null = null,
    readonly expectedDataType: EDataTypes | null = null,
    readonly actualDataType: EDataTypes | null = null,
    readonly passed: boolean | null = null,
    readonly result: IScenarioRunResult | null = null,
  ) {
    this.timestamp = new Date();
  }
}
