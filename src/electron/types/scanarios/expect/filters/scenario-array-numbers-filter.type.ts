export enum EScenarioArrayNumbersFilterKind {
  EQUAL,
  NOT_EQUAL,
  LENGTH_MORE_THAN,
  LENGTH_LESS_THAN,
  LENGTH_EXACT,
  CONTAINS,
  NOT_CONTAINS,
  EVERY_MORE_THAN,
  EVERY_LESS_THAN,
  EVERY_MORE_OR_EQUAL,
  EVERY_LESS_OR_EQUAL,
  INDEX_MORE_THAN,
  INDEX_LESS_THAN,
  SUM_MORE_THAN,
  SUM_LESS_THAN,
  AVERAGE_MORE_THAN,
  AVERAGE_LESS_THAN,
  MEDIAN_MORE_THAN,
  MEDIAN_LESS_THAN,
}

export interface IScenarioArrayNumbersFilter {
  kind: EScenarioArrayNumbersFilterKind;
  /**
   * Array operand for EQUAL / NOT_EQUAL.
   * Empty array is a valid empty expected value.
   */
  arrayValue: number[] | null;
  /** Scalar for length / contains / every / sum / average / median / index value. */
  numberValue: number | null;
  /** Index for INDEX_* kinds (0-based or 1-based — runtime decides; stored as number). */
  index: number | null;
}
