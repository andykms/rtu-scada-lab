import { EDataTypes } from "../../../data-types/base-data-type.type";
import { IScenarioNumberFilter } from "./scenario-number-filter.type";
import { IScenarioStringFilter } from "./scenario-string-filter.type";
import { IScenarioArrayNumbersFilter } from "./scenario-array-numbers-filter.type";
import { IScenarioArrayStringsFilter } from "./scenario-array-strings-filter.type";
import { IScenarioBytesFilter } from "./scenario-bytes-filter.type";
import { IScenarioBooleanFilter } from "./scenario-boolean-filter.type";
import { IScenarioMediaFilter } from "./scenario-media-filter.type";
import {
  IScenarioArrayAnyFilter,
  IScenarioJsonField,
} from "./scenario-nested-filters.type";

/**
 * Type-specific expect filters for "block received typed data".
 * Exactly one list matching `dataType` should be non-null / non-empty.
 * Within a list, filter kinds may repeat.
 */
export interface IScenarioTypedDataFilters {
  dataType: EDataTypes;
  numberFilters: IScenarioNumberFilter[] | null;
  stringFilters: IScenarioStringFilter[] | null;
  arrayNumbersFilters: IScenarioArrayNumbersFilter[] | null;
  arrayStringsFilters: IScenarioArrayStringsFilter[] | null;
  bytesFilters: IScenarioBytesFilter[] | null;
  booleanFilters: IScenarioBooleanFilter[] | null;
  /** IMAGE / VIDEO / AUDIO / PDF / ANY_FILE */
  mediaFilters: IScenarioMediaFilter[] | null;
  jsonFields: IScenarioJsonField[] | null;
  arrayAnyFilters: IScenarioArrayAnyFilter[] | null;
}
