/**
 * How to interpret "block received data".
 */
export enum EScenarioBlockReceivedCheckKind {
  /** Received any data. */
  ANY,
  /**
   * Pick the N-th received value (1-based).
   * Default order is 1 when this kind is used.
   */
  ORDER,
  /** Received data of a specific type, optionally with filters. */
  TYPED,
}
