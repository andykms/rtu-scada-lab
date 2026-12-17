export enum EScenarioBytesFilterKind {
  EQUAL,
  NOT_EQUAL,
  SIZE_EQUAL,
  SIZE_MORE_THAN,
  SIZE_LESS_THAN,
  /** After decoding to string — nested string checks. */
  AS_STRING_LENGTH_EXACT,
  AS_STRING_LENGTH_MORE_THAN,
  AS_STRING_LENGTH_LESS_THAN,
  AS_STRING_REGEX,
}

export interface IScenarioBytesFilter {
  kind: EScenarioBytesFilterKind;
  /** Base64 for EQUAL / NOT_EQUAL. */
  base64Value: string | null;
  /** Size or as-string length. */
  numberValue: number | null;
  /** Regex or as-string content when kind needs a string operand. */
  stringValue: string | null;
}
