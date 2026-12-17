import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { IInputWorkerData } from "../../../../types/workers/input-data-worker.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";

const JSON_PREFIX = "JSON";
const FORBIDDEN_PATH_KEYS = new Set(["__proto__", "prototype", "constructor"]);

export class HttpPayloadResolver {
  static resolve(
    configured: string | null,
    fromBlock: boolean,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): unknown {
    if (!fromBlock) {
      return configured ?? "";
    }
    if (!incoming) {
      throw new AppError(
        `Значение HTTP-поля должно прийти из блока, но входные данные отсутствуют`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    return this.readFromPayload(configured ?? "", incoming.data);
  }

  static asString(value: unknown): string {
    if (value == null) {
      return "";
    }
    if (typeof value === "string") {
      return value;
    }
    if (Buffer.isBuffer(value)) {
      return value.toString();
    }
    if (typeof value === "object") {
      return JSON.stringify(value);
    }
    return String(value);
  }

  static asBuffer(value: unknown): Buffer {
    if (Buffer.isBuffer(value)) {
      return value;
    }
    if (value instanceof ArrayBuffer) {
      return Buffer.from(value);
    }
    if (typeof value === "string") {
      return Buffer.from(value);
    }
    if (value == null) {
      return Buffer.alloc(0);
    }
    return Buffer.from(this.asString(value));
  }

  private static readFromPayload(
    configured: string,
    data: IBaseDataType<EDataTypes, unknown>,
  ): unknown {
    switch (data.dataType) {
      case EDataTypes.JSON:
      case EDataTypes.ARRAY_NUMBERS:
      case EDataTypes.ARRAY_STRINGS:
      case EDataTypes.ARRAY_ANY:
        return this.readJsonPath(data.getNativeValue(), configured);
      case EDataTypes.BYTES:
      case EDataTypes.IMAGE:
      case EDataTypes.AUDIO:
      case EDataTypes.VIDEO:
      case EDataTypes.PDF:
      case EDataTypes.ANY_FILE:
        return data.valueSource;
      default:
        return data.getNativeValue();
    }
  }

  private static readJsonPath(source: unknown, configured: string): unknown {
    const path = configured.startsWith(JSON_PREFIX)
      ? configured.slice(JSON_PREFIX.length)
      : configured;
    const keys = path
      .split(".")
      .map((key) => key.trim())
      .filter((key) => key.length > 0);
    let current = source;
    for (const key of keys) {
      if (
        FORBIDDEN_PATH_KEYS.has(key) ||
        current == null ||
        typeof current !== "object"
      ) {
        throw new AppError(
          `Не удалось прочитать JSON-путь ${configured}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
      }
      current = (current as Record<string, unknown>)[key];
    }
    return current;
  }
}
