export enum EScenarioArrayStringsFilterKind {
  EQUAL,
  NOT_EQUAL,
  LENGTH_MORE_THAN,
  LENGTH_LESS_THAN,
  LENGTH_EXACT,
  CONTAINS,
  INDEX_EQUAL,
  INDEX_LENGTH_MORE_THAN,
  INDEX_LENGTH_LESS_THAN,
  INDEX_LENGTH_EXACT,
  INDEX_REGEX,
}

export interface IScenarioArrayStringsFilter {
  kind: EScenarioArrayStringsFilterKind;
  /** Array operand for EQUAL / NOT_EQUAL. Empty = empty array. */
  arrayValue: string[] | null;
  /** String for CONTAINS / INDEX_EQUAL / INDEX_REGEX. */
  stringValue: string | null;
  /** Length / index-length comparisons. */
  numberValue: number | null;
  /** Index for INDEX_* kinds. */
  index: number | null;
}
