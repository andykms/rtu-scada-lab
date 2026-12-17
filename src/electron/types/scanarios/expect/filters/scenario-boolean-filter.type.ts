export enum EScenarioBooleanFilterKind {
  EQUAL_TRUE,
  EQUAL_FALSE,
}

export interface IScenarioBooleanFilter {
  kind: EScenarioBooleanFilterKind;
}
