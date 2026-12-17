import { EDataTypes } from "../../../../data-types/base-data-type.type";

export type TTcpServerBlockResponseData =
  | EDataTypes.BYTES
  | EDataTypes.STRING
  | EDataTypes.NUMBER
  | EDataTypes.IMAGE
  | EDataTypes.AUDIO
  | EDataTypes.VIDEO;

export const TcpServerAvailableData = new Set([
  EDataTypes.BYTES,
  EDataTypes.STRING,
  EDataTypes.NUMBER,
  EDataTypes.AUDIO,
  EDataTypes.VIDEO,
]);
