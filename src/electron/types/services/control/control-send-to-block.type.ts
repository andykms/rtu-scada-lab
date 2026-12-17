import { EDataTypes } from "../../data-types/base-data-type.type";
import { EControlSendValueMode } from "./control-send-value-mode.type";

/**
 * Custom payload for SEND_TO_BLOCK when mode is CUSTOM.
 * Only the field matching the target input type is used.
 * For JSON, the string may contain `$data` placeholders.
 * For BYTES, value is base64.
 * For media/file types, value is an absolute path (copied into app storage at runtime).
 */
export interface IControlCustomSendValue {
  numberValue: number | null;
  stringValue: string | null;
  arrayNumbersValue: number[] | null;
  arrayStringsValue: string[] | null;
  jsonValue: string | null;
  booleanValue: boolean | null;
  bytesBase64: string | null;
  filePath: string | null;
}

export interface IControlSendToBlockAction {
  targetBlockId: number;
  valueMode: EControlSendValueMode;
  /** Required when valueMode is CUSTOM; ignored for PASSTHROUGH. */
  customValue: IControlCustomSendValue | null;
  /** Expected target input type (must match observed or custom payload). */
  targetDataType: EDataTypes;
}
