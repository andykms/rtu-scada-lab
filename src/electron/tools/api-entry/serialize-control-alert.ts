import { EDataTypes, IBaseDataType } from "../../types/data-types/base-data-type.type";
import { IControlAlert } from "../../types/services/control/control-alert-base.type";

/** Serializable control alert for the renderer (methods/Buffers do not survive IPC). */
export interface ISerializedControlAlert {
  workerId: number;
  message: string | null;
  timestamp: string;
  filters: IControlAlert["filters"];
  rules: IControlAlert["rules"];
  dataType: EDataTypes | null;
  dataValue: unknown;
}

export function serializeControlAlert(
  alert: IControlAlert,
): ISerializedControlAlert {
  return {
    workerId: alert.workerId,
    message: alert.message,
    timestamp: new Date(alert.timestamp).toISOString(),
    filters: alert.filters,
    rules: alert.rules,
    dataType: alert.data?.dataType ?? null,
    dataValue: extractDataValue(alert.data),
  };
}

function extractDataValue(
  data: IBaseDataType<EDataTypes, unknown> | null | undefined,
): unknown {
  if (!data) {
    return null;
  }
  try {
    if (typeof data.getNativeValue === "function") {
      const native = data.getNativeValue();
      return stringifyNative(native);
    }
  } catch {
    // fall through
  }

  const withValue = data as IBaseDataType<EDataTypes, unknown> & {
    value?: unknown;
  };
  if (withValue.value !== undefined) {
    return stringifyNative(withValue.value);
  }

  try {
    const source = data.valueSource;
    if (Buffer.isBuffer(source)) {
      if (data.dataType === EDataTypes.NUMBER) {
        return Number(source.toString());
      }
      if (data.dataType === EDataTypes.BOOLEAN) {
        return source.toString() === "true" || source[0] === 1;
      }
      if (
        data.dataType === EDataTypes.JSON ||
        data.dataType === EDataTypes.ARRAY_NUMBERS ||
        data.dataType === EDataTypes.ARRAY_STRINGS
      ) {
        return JSON.parse(source.toString());
      }
      if (
        data.dataType === EDataTypes.BYTES ||
        data.dataType === EDataTypes.IMAGE ||
        data.dataType === EDataTypes.VIDEO ||
        data.dataType === EDataTypes.AUDIO ||
        data.dataType === EDataTypes.PDF ||
        data.dataType === EDataTypes.ANY_FILE
      ) {
        return `<${source.length} bytes>`;
      }
      return source.toString();
    }
  } catch {
    // ignore
  }
  return null;
}

function stringifyNative(native: unknown): unknown {
  if (Buffer.isBuffer(native)) {
    return `<${native.length} bytes>`;
  }
  if (native instanceof Date) {
    return native.toISOString();
  }
  return native;
}
