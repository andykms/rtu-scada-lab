/**
 * Number filters for expect conditions.
 * Multiple filters of the same kind are allowed (e.g. two MORE_THAN).
 */
export enum EScenarioNumberFilterKind {
  MORE_THAN,
  LESS_THAN,
  MORE_OR_EQUAL,
  LESS_OR_EQUAL,
  EQUAL,
  NOT_EQUAL,
  EVEN,
  ODD,
  INTEGER,
  NOT_INTEGER,
  /** Value is the divisor. */
  DIVISIBLE_BY,
}

export interface IScenarioNumberFilter {
  kind: EScenarioNumberFilterKind;
  /**
   * Used for comparison kinds and DIVISIBLE_BY.
   * Null for EVEN / ODD / INTEGER / NOT_INTEGER.
   */
  value: number | null;
}
