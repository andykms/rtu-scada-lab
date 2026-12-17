export enum EScenarioMediaFilterKind {
  SIZE_MORE_THAN,
  SIZE_LESS_THAN,
  SIZE_EXACT,
}

/** Filters for IMAGE / VIDEO / AUDIO / PDF / ANY_FILE. */
export interface IScenarioMediaFilter {
  kind: EScenarioMediaFilterKind;
  bytes: number;
}
