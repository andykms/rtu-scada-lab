import { EDataTypes, IBaseDataType } from "../../data-types/base-data-type.type";
import { IControlActionRule } from "./control-action-rule.type";
import { IControlFilters } from "./filters/control-filters.type";

/**
 * Shared payload for control emergency and warning events.
 */
export interface IControlAlert {
  data: IBaseDataType<EDataTypes, unknown>;
  /** Filters the payload was evaluated against. */
  filters: IControlFilters;
  /** Action rules of the watch that produced the alert. */
  rules: IControlActionRule[];
  workerId: number;
  timestamp: Date;
  message: string | null;
}
