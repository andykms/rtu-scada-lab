import { EScenarioBlockReceivedCheckKind } from "./scenario-block-received-check-kind.type";
import { IScenarioTypedDataFilters } from "./filters/scenario-typed-data-filters.type";

/**
 * Expect: block received data.
 */
export interface IScenarioBlockReceivedExpect {
  blockId: number;
  checkKind: EScenarioBlockReceivedCheckKind;
  /**
   * 1-based order among received values.
   * Used when checkKind is ORDER; default at runtime is 1.
   */
  order: number | null;
  /** Used when checkKind is TYPED. */
  typedFilters: IScenarioTypedDataFilters | null;
}
