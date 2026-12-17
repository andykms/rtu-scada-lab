import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { BooleanClass } from "../../../../classes/data-types/boolean/boolean.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { ArrayStringsClass } from "../../../../classes/data-types/array-strings/array-strings.class";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";

export class ConverterNativeReader {
  static asString(data: IBaseDataType<EDataTypes, unknown>): string {
    const native = this.safeNative(data);
    if (typeof native === "string") {
      return native;
    }
    return data.valueSource.toString();
  }

  static asNumber(data: IBaseDataType<EDataTypes, unknown>): number {
    if (data instanceof NumberClass) {
      return data.value;
    }
    const native = this.safeNative(data);
    if (typeof native === "number" && Number.isFinite(native)) {
      return native;
    }
    const parsed = Number(native ?? data.valueSource.toString());
    if (!Number.isFinite(parsed)) {
      throw new AppError(
        `Не удалось прочитать числовое значение`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  static asBoolean(data: IBaseDataType<EDataTypes, unknown>): boolean {
    if (data instanceof BooleanClass) {
      return data.value;
    }
    const native = this.safeNative(data);
    if (typeof native === "boolean") {
      return native;
    }
    throw new AppError(
      `Не удалось прочитать логическое значение`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  static asNumberArray(data: IBaseDataType<EDataTypes, unknown>): number[] {
    if (data instanceof ArrayNumbersClass) {
      return data.array;
    }
    const native = this.safeNative(data);
    if (!Array.isArray(native) || native.some((item) => typeof item !== "number")) {
      throw new AppError(
        `Не удалось прочитать массив чисел`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return native;
  }

  static asStringArray(data: IBaseDataType<EDataTypes, unknown>): string[] {
    if (data instanceof ArrayStringsClass) {
      return data.array;
    }
    const native = this.safeNative(data);
    if (!Array.isArray(native) || native.some((item) => typeof item !== "string")) {
      throw new AppError(
        `Не удалось прочитать массив строк`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return native;
  }

  static asJson(data: IBaseDataType<EDataTypes, unknown>): unknown {
    const native = this.safeNative(data);
    if (native === undefined) {
      throw new AppError(
        `Не удалось прочитать JSON`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return native;
  }

  static asBuffer(data: IBaseDataType<EDataTypes, unknown>): Buffer {
    return data.valueSource;
  }

  static toDisplayString(data: IBaseDataType<EDataTypes, unknown>): string {
    switch (data.dataType) {
      case EDataTypes.STRING:
        return this.asString(data);
      case EDataTypes.NUMBER:
        return String(this.asNumber(data));
      case EDataTypes.BOOLEAN:
        return String(this.asBoolean(data));
      case EDataTypes.JSON:
      case EDataTypes.ARRAY_NUMBERS:
      case EDataTypes.ARRAY_STRINGS: {
        try {
          return JSON.stringify(this.safeNative(data));
        } catch {
          return data.valueSource.toString();
        }
      }
      default:
        return `[${EDataTypes[data.dataType] ?? data.dataType} ${data.valueSource.byteLength} bytes]`;
    }
  }

  private static safeNative(data: IBaseDataType<EDataTypes, unknown>): unknown {
    try {
      return data.getNativeValue();
    } catch {
      return undefined;
    }
  }
}
