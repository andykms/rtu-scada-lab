export enum EScenarioStringFilterKind {
  EQUAL,
  NOT_EQUAL,
  LENGTH_MORE_THAN,
  LENGTH_LESS_THAN,
  LENGTH_EXACT,
  REGEX,
}

export interface IScenarioStringFilter {
  kind: EScenarioStringFilterKind;
  /** String operand for EQUAL / NOT_EQUAL / REGEX. */
  stringValue: string | null;
  /** Numeric operand for length kinds. */
  numberValue: number | null;
}
