import { StringClass } from "../../../../classes/data-types/string/string.class";
import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { BytesClass } from "../../../../classes/data-types/bytes/bytes.class";
import { ImageClass } from "../../../../classes/data-types/files/image/image.class";
import { AudioClass } from "../../../../classes/data-types/files/audio/audio.class";
import { VideoClass } from "../../../../classes/data-types/files/video/video.class";
import { PdfClass } from "../../../../classes/data-types/files/pdf/pdf.class";
import { JsonClass } from "../../../../classes/data-types/JSON/json.class";
import { AnyFileClass } from "../../../../classes/data-types/files/any-file/any-file.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { ArrayStringsClass } from "../../../../classes/data-types/array-strings/array-strings.class";
import { BooleanClass } from "../../../../classes/data-types/boolean/boolean.class";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";

export class ConverterDataTypeFactory {
  static fromNative(
    dataType: EDataTypes,
    value: unknown,
  ): IBaseDataType<EDataTypes, unknown> {
    switch (dataType) {
      case EDataTypes.STRING:
        return new StringClass(this.asString(value));
      case EDataTypes.NUMBER:
        return new NumberClass(this.asFiniteNumber(value));
      case EDataTypes.BOOLEAN:
        return new BooleanClass(this.asBoolean(value));
      case EDataTypes.BYTES:
        return new BytesClass(this.asBuffer(value));
      case EDataTypes.IMAGE:
        return new ImageClass(this.asBuffer(value));
      case EDataTypes.AUDIO:
        return new AudioClass(this.asBuffer(value));
      case EDataTypes.VIDEO:
        return new VideoClass(this.asBuffer(value));
      case EDataTypes.PDF:
        return new PdfClass(this.asBuffer(value));
      case EDataTypes.ANY_FILE:
        return new AnyFileClass(this.asBuffer(value));
      case EDataTypes.JSON:
        return new JsonClass(this.asObject(value));
      case EDataTypes.ARRAY_NUMBERS:
        return new ArrayNumbersClass(this.asNumberArray(value));
      case EDataTypes.ARRAY_STRINGS:
        return new ArrayStringsClass(this.asStringArray(value));
      default:
        throw new AppError(
          `Неподдерживаемый тип данных преобразователя: ${dataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  private static asString(value: unknown): string {
    if (typeof value === "string") {
      return value;
    }
    if (Buffer.isBuffer(value)) {
      return value.toString();
    }
    if (value === undefined) {
      return "";
    }
    return typeof value === "object" ? JSON.stringify(value) : String(value);
  }

  private static asFiniteNumber(value: unknown): number {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) {
      throw new AppError(
        `Значение не является числом`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private static asBoolean(value: unknown): boolean {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "number") {
      return value !== 0;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (normalized === "true" || normalized === "1") {
        return true;
      }
      if (normalized === "false" || normalized === "0") {
        return false;
      }
    }
    throw new AppError(
      `Значение не является логическим`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static asBuffer(value: unknown): Buffer {
    if (Buffer.isBuffer(value)) {
      return value;
    }
    if (typeof value === "string") {
      return Buffer.from(value);
    }
    if (value instanceof Uint8Array) {
      return Buffer.from(value);
    }
    return Buffer.from(this.asString(value));
  }

  private static asObject(value: unknown): Object {
    if (value !== null && typeof value === "object") {
      return value;
    }
    if (typeof value === "string") {
      const parsed: unknown = JSON.parse(value);
      if (parsed !== null && typeof parsed === "object") {
        return parsed;
      }
    }
    throw new AppError(
      `Значение не является JSON-объектом`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static asNumberArray(value: unknown): number[] {
    if (!Array.isArray(value)) {
      throw new AppError(
        `Значение не является массивом чисел`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return value.map((item) => this.asFiniteNumber(item));
  }

  private static asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      throw new AppError(
        `Значение не является массивом строк`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return value.map((item) => this.asString(item));
  }
}
