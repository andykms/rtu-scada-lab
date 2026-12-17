export enum EScenarioErrorScope {
  BLOCK,
  GLOBAL,
}

export enum EScenarioBlockErrorReason {
  TYPE_ERROR,
  /** Network blocks only. */
  CONNECTION_ERROR,
}

export enum EScenarioGlobalErrorReason {
  APP_STOPPED,
}
