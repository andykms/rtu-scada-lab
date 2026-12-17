import { EDataTypes } from "../../../data-types/base-data-type.type";
import { IControlFilterJsonConfig } from "./control-filter.json.type";
import {
  IControlFilterArrayNumbersConfig,
  IControlFilterArrayStringsConfig,
  IControlFilterBooleanConfig,
  IControlFilterBytesConfig,
  IControlFilterMediaConfig,
  IControlFilterNumberConfig,
  IControlFilterStringConfig,
} from "./control-filter.primitive.type";

/**
 * Type-specific filter bag for a control watch.
 * Exactly one config matching `dataType` should be set.
 */
export interface IControlFilters {
  numberConfig: IControlFilterNumberConfig | null;
  stringConfig: IControlFilterStringConfig | null;
  arrayNumbersConfig: IControlFilterArrayNumbersConfig | null;
  arrayStringsConfig: IControlFilterArrayStringsConfig | null;
  bytesConfig: IControlFilterBytesConfig | null;
  jsonConfig: IControlFilterJsonConfig | null;
  booleanConfig: IControlFilterBooleanConfig | null;
  /** IMAGE / VIDEO / AUDIO / PDF / ANY_FILE */
  mediaConfig: IControlFilterMediaConfig | null;
}

/** Media-like data types that use `mediaConfig`. */
export const CONTROL_MEDIA_DATA_TYPES: EDataTypes[] = [
  EDataTypes.IMAGE,
  EDataTypes.VIDEO,
  EDataTypes.AUDIO,
  EDataTypes.PDF,
  EDataTypes.ANY_FILE,
];
