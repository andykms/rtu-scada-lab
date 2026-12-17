import { IScenarioDataPayload } from "../payload/scenario-data-payload.type";

/** SEND_DATA_TO_BLOCK */
export interface IScenarioSendDataToBlockAction {
  blockId: number;
  payload: IScenarioDataPayload;
}

/**
 * SIMULATE_DATA_FROM_BLOCK — force emission to receivers.
 * Target block must be able to produce/send data.
 */
export interface IScenarioSimulateDataFromBlockAction {
  blockId: number;
  payload: IScenarioDataPayload;
}

/**
 * MOCK_BLOCK — substitute payload when the block itself emits.
 */
export interface IScenarioMockBlockAction {
  blockId: number;
  payload: IScenarioDataPayload;
}

/** WAIT — delay in milliseconds. */
export interface IScenarioWaitAction {
  delayMs: number;
}

/** DISABLE_BLOCKS */
export interface IScenarioDisableBlocksAction {
  blockIds: number[];
}

/** ENABLE_BLOCKS */
export interface IScenarioEnableBlocksAction {
  blockIds: number[];
}
