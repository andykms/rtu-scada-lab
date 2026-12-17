import { EDataTypes } from "../../../data-types/base-data-type.type";
import { IScenarioNumberFilter } from "./scenario-number-filter.type";
import { IScenarioStringFilter } from "./scenario-string-filter.type";
import { IScenarioArrayNumbersFilter } from "./scenario-array-numbers-filter.type";
import { IScenarioArrayStringsFilter } from "./scenario-array-strings-filter.type";
import { IScenarioBooleanFilter } from "./scenario-boolean-filter.type";
import { IScenarioBytesFilter } from "./scenario-bytes-filter.type";

/**
 * JSON field type inside expect filters.
 * Nested JSON and ARRAY_ANY recurse through the same structures.
 */
export type TScenarioJsonFieldDataType =
  | EDataTypes.STRING
  | EDataTypes.NUMBER
  | EDataTypes.ARRAY_NUMBERS
  | EDataTypes.BOOLEAN
  | EDataTypes.BYTES
  | EDataTypes.ARRAY_ANY
  | EDataTypes.JSON;

export type TScenarioArrayAnyIndexElementType =
  | EDataTypes.NUMBER
  | EDataTypes.STRING
  | EDataTypes.ARRAY_NUMBERS
  | EDataTypes.ARRAY_STRINGS
  | EDataTypes.BOOLEAN
  | EDataTypes.ARRAY_ANY
  | EDataTypes.JSON;

export enum EScenarioArrayAnyFilterKind {
  LENGTH_EXACT,
  LENGTH_MORE_THAN,
  LENGTH_LESS_THAN,
  /** Element at index has a given type + nested filters. */
  INDEX_ELEMENT_TYPE,
}

export interface IScenarioArrayAnyFilter {
  kind: EScenarioArrayAnyFilterKind;
  numberValue: number | null;
  index: number | null;
  elementType: TScenarioArrayAnyIndexElementType | null;
  numberFilters: IScenarioNumberFilter[] | null;
  stringFilters: IScenarioStringFilter[] | null;
  arrayNumbersFilters: IScenarioArrayNumbersFilter[] | null;
  arrayStringsFilters: IScenarioArrayStringsFilter[] | null;
  booleanFilters: IScenarioBooleanFilter[] | null;
  bytesFilters: IScenarioBytesFilter[] | null;
  arrayAnyFilters: IScenarioArrayAnyFilter[] | null;
  jsonFields: IScenarioJsonField[] | null;
}

/**
 * One JSON field definition for expect typed-data / nested JSON checks.
 * Filters arrays may contain duplicates of the same kind.
 */
export interface IScenarioJsonField {
  fieldName: string;
  isRequired: boolean;
  type: TScenarioJsonFieldDataType;
  numberFilters: IScenarioNumberFilter[] | null;
  stringFilters: IScenarioStringFilter[] | null;
  arrayNumbersFilters: IScenarioArrayNumbersFilter[] | null;
  booleanFilters: IScenarioBooleanFilter[] | null;
  bytesFilters: IScenarioBytesFilter[] | null;
  arrayAnyFilters: IScenarioArrayAnyFilter[] | null;
  /** Nested JSON fields when type is json. */
  jsonFields: IScenarioJsonField[] | null;
}
