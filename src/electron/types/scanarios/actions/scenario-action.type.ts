import { EScenarioActionType } from "../scenario-action-type.type";
import { IScenarioExpectAction } from "../expect/scenario-expect-action.type";
import {
  IScenarioDisableBlocksAction,
  IScenarioEnableBlocksAction,
  IScenarioMockBlockAction,
  IScenarioSendDataToBlockAction,
  IScenarioSimulateDataFromBlockAction,
  IScenarioWaitAction,
} from "./scenario-action-bodies.type";

/**
 * One action inside a scenario step.
 * Exactly one body matching `actionType` is non-null.
 */
export interface IScenarioAction {
  actionType: EScenarioActionType;
  sendDataToBlock?: IScenarioSendDataToBlockAction | null;
  simulateDataFromBlock?: IScenarioSimulateDataFromBlockAction | null;
  mockBlock?: IScenarioMockBlockAction | null;
  expect?: IScenarioExpectAction | null;
  wait?: IScenarioWaitAction | null;
  disableBlocks?: IScenarioDisableBlocksAction | null;
  enableBlocks?: IScenarioEnableBlocksAction | null;
}
