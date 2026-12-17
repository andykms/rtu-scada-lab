import { EDataTypes } from "../../data-types/base-data-type.type";

/**
 * Data types allowed in scenario send / simulate / mock payloads.
 * Intentionally may differ from the target block's configured types.
 */
export type TScenarioPayloadDataType =
  | EDataTypes.NUMBER
  | EDataTypes.STRING
  | EDataTypes.ARRAY_STRINGS
  | EDataTypes.ARRAY_NUMBERS
  | EDataTypes.BOOLEAN
  | EDataTypes.BYTES
  | EDataTypes.JSON;

/**
 * Typed payload used by send / simulate / mock actions.
 * Exactly one value field matching `dataType` is used;
 * unused fields are null / empty arrays.
 * Empty `arrayStringsValue` / `arrayNumbersValue` means an empty array.
 * `jsonValue` is raw text — no JSON validation at config time.
 * `bytesBase64` is base64 text.
 */
export interface IScenarioDataPayload {
  dataType: TScenarioPayloadDataType;
  numberValue: number | null;
  stringValue: string | null;
  arrayStringsValue: string[];
  arrayNumbersValue: number[];
  booleanValue: boolean | null;
  bytesBase64: string | null;
  jsonValue: string | null;
}
