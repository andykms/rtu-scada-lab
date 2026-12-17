/**
 * Scenario action kinds.
 * Multiple actions in one step run simultaneously.
 */
export enum EScenarioActionType {
  /** Push data into a block (types may intentionally mismatch). */
  SEND_DATA_TO_BLOCK,
  /**
   * Force a producing block to emit data to its receivers during the scenario.
   * Block must be able to send data to other blocks.
   */
  SIMULATE_DATA_FROM_BLOCK,
  /**
   * When the block itself decides to emit data, substitute the payload.
   * Unlike simulation, does not force emission.
   */
  MOCK_BLOCK,
  /** Assert conditions (may combine several with AND/OR and per-condition NOT). */
  EXPECT,
  /** Wait for a period in milliseconds. */
  WAIT,
  /** Disable (turn off) given blocks. */
  DISABLE_BLOCKS,
  /** Enable previously disabled blocks. */
  ENABLE_BLOCKS,
}
