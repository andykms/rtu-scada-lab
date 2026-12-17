import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  EConverterInputArrayNumbersOutputNumberType,
  EConverterInputArrayStringsOnNotNumberType,
  EConverterInputArrayStringsOutputStringType,
  IConverterTypeConfig,
} from "../../../../types/blocks/internal-blocks/converter/converter.type-config.type";
import { IConverterBlock } from "../../../../types/blocks/internal-blocks/converter/converter.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { ConverterDataTypeFactory } from "./converter-data-type.factory";
import { ConverterNativeReader } from "./converter-native.reader";
import { ConverterPipelineError } from "./converter-pipeline.error";

const JSON_PREFIX = "JSON";
const FORBIDDEN_PATH_KEYS = new Set(["__proto__", "prototype", "constructor"]);

export class ConverterTypeTransformer {
  static resolveOutputType(block: IConverterBlock): EDataTypes | null {
    const { convertTypeConfig, inputDataType } = block;
    switch (inputDataType) {
      case EDataTypes.STRING:
        return convertTypeConfig.inputTypeString?.outputType ?? null;
      case EDataTypes.NUMBER:
        return convertTypeConfig.inputTypeNumber?.outputType ?? null;
      case EDataTypes.BYTES:
        return convertTypeConfig.inputTypeBytes?.outputType ?? null;
      case EDataTypes.IMAGE:
        return convertTypeConfig.inputTypeImage?.outputType ?? null;
      case EDataTypes.VIDEO:
        return convertTypeConfig.inputTypeVideo?.outputType ?? null;
      case EDataTypes.AUDIO:
        return convertTypeConfig.inputTypeAudio?.outputType ?? null;
      case EDataTypes.ANY_FILE:
        return convertTypeConfig.inputTypeAnyFile?.outputType ?? null;
      case EDataTypes.JSON: {
        const jsonConfig = convertTypeConfig.inputTypeJson;
        if (!jsonConfig) {
          return null;
        }
        if (jsonConfig.jsonFieldConfig.path) {
          return jsonConfig.jsonFieldConfig.outputType;
        }
        return jsonConfig.outputType;
      }
      case EDataTypes.ARRAY_NUMBERS:
        return convertTypeConfig.inputTypeArrayNumbers?.outputType ?? null;
      case EDataTypes.ARRAY_STRINGS:
        return convertTypeConfig.inputTypeArrayStrings?.outputType ?? null;
      case EDataTypes.BOOLEAN:
        return convertTypeConfig.inputTypeBoolean?.outputType ?? null;
      default:
        return null;
    }
  }

  static convert(
    block: IConverterBlock,
    data: IBaseDataType<EDataTypes, unknown>,
  ): IBaseDataType<EDataTypes, unknown> {
    try {
      if (data.dataType !== block.inputDataType) {
        throw new AppError(
          `Преобразователь ожидает тип ${EDataTypes[block.inputDataType] ?? block.inputDataType}, получен ${EDataTypes[data.dataType] ?? data.dataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
      }
      const outputType = this.resolveOutputType(block);
      if (outputType == null) {
        throw new AppError(
          `В блоке преобразователя с id ${block.blockId} не настроен тип отдаваемых данных`,
          EAppErrorCodes.NotFullConfigurations,
        );
      }
      const native = this.convertNative(block, data, outputType);
      return ConverterDataTypeFactory.fromNative(outputType, native);
    } catch (error) {
      throw this.asTypeError(error);
    }
  }

  private static convertNative(
    block: IConverterBlock,
    data: IBaseDataType<EDataTypes, unknown>,
    outputType: EDataTypes,
  ): unknown {
    const config = block.convertTypeConfig;
    switch (block.inputDataType) {
      case EDataTypes.STRING:
        return this.fromString(ConverterNativeReader.asString(data), config, outputType);
      case EDataTypes.NUMBER:
        return this.fromNumber(ConverterNativeReader.asNumber(data), outputType);
      case EDataTypes.BYTES:
        return this.fromBuffer(ConverterNativeReader.asBuffer(data), outputType);
      case EDataTypes.IMAGE:
      case EDataTypes.VIDEO:
      case EDataTypes.AUDIO:
      case EDataTypes.ANY_FILE:
        return this.fromMedia(ConverterNativeReader.asBuffer(data), outputType);
      case EDataTypes.JSON:
        return this.fromJson(ConverterNativeReader.asJson(data), config, outputType);
      case EDataTypes.ARRAY_NUMBERS:
        return this.fromArrayNumbers(
          ConverterNativeReader.asNumberArray(data),
          config,
          outputType,
        );
      case EDataTypes.ARRAY_STRINGS:
        return this.fromArrayStrings(
          ConverterNativeReader.asStringArray(data),
          config,
          outputType,
        );
      case EDataTypes.BOOLEAN:
        return this.fromBoolean(ConverterNativeReader.asBoolean(data), outputType);
      default:
        throw new AppError(
          `Тип ${EDataTypes[block.inputDataType] ?? block.inputDataType} не поддерживается преобразователем`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  private static fromString(
    value: string,
    config: IConverterTypeConfig,
    outputType: EDataTypes,
  ): unknown {
    switch (outputType) {
      case EDataTypes.STRING:
        return value;
      case EDataTypes.NUMBER:
        return this.parseNumber(value, "строку");
      case EDataTypes.BYTES:
        return Buffer.from(value);
      case EDataTypes.ARRAY_STRINGS: {
        const splitConfig = config.inputTypeString?.arrayStringsConfig;
        if (splitConfig?.splitConfig?.separator != null) {
          return value.split(splitConfig.splitConfig.separator);
        }
        return [value];
      }
      default:
        throw this.unsupported("STRING", outputType);
    }
  }

  private static fromNumber(value: number, outputType: EDataTypes): unknown {
    switch (outputType) {
      case EDataTypes.NUMBER:
        return value;
      case EDataTypes.STRING:
        return String(value);
      case EDataTypes.BYTES:
        return Buffer.from(String(value));
      case EDataTypes.BOOLEAN:
        return value !== 0;
      default:
        throw this.unsupported("NUMBER", outputType);
    }
  }

  private static fromBuffer(value: Buffer, outputType: EDataTypes): unknown {
    switch (outputType) {
      case EDataTypes.BYTES:
      case EDataTypes.IMAGE:
      case EDataTypes.VIDEO:
      case EDataTypes.AUDIO:
      case EDataTypes.ANY_FILE:
      case EDataTypes.PDF:
        return value;
      case EDataTypes.STRING:
        return value.toString();
      case EDataTypes.NUMBER:
        return this.parseNumber(value.toString(), "байты");
      default:
        throw this.unsupported("BYTES", outputType);
    }
  }

  private static fromMedia(value: Buffer, outputType: EDataTypes): unknown {
    switch (outputType) {
      case EDataTypes.IMAGE:
      case EDataTypes.VIDEO:
      case EDataTypes.AUDIO:
      case EDataTypes.ANY_FILE:
      case EDataTypes.BYTES:
        return value;
      default:
        throw this.unsupported("MEDIA", outputType);
    }
  }

  private static fromJson(
    value: unknown,
    config: IConverterTypeConfig,
    outputType: EDataTypes,
  ): unknown {
    const jsonConfig = config.inputTypeJson;
    if (!jsonConfig) {
      throw new AppError(
        `Не задана конфигурация преобразования JSON`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const path = jsonConfig.jsonFieldConfig.path?.trim() ?? "";
    const source = path ? this.readJsonPath(value, path) : value;
    return this.coerceJsonValue(source, outputType, path.length === 0);
  }

  private static coerceJsonValue(
    value: unknown,
    outputType: EDataTypes,
    wholeDocument: boolean,
  ): unknown {
    switch (outputType) {
      case EDataTypes.JSON:
        return value;
      case EDataTypes.STRING:
        return typeof value === "string" ? value : JSON.stringify(value);
      case EDataTypes.BYTES:
        return typeof value === "string" || Buffer.isBuffer(value)
          ? this.asBuffer(value)
          : Buffer.from(JSON.stringify(value));
      case EDataTypes.ARRAY_NUMBERS:
        return this.asNumberArray(value);
      case EDataTypes.ARRAY_STRINGS:
        return this.asStringArray(value);
      case EDataTypes.NUMBER:
        return this.parseNumber(value, "JSON");
      case EDataTypes.BOOLEAN:
        return ConverterDataTypeFactory.fromNative(EDataTypes.BOOLEAN, value).getNativeValue();
      case EDataTypes.IMAGE:
      case EDataTypes.VIDEO:
      case EDataTypes.AUDIO:
      case EDataTypes.PDF:
      case EDataTypes.ANY_FILE:
        if (wholeDocument) {
          throw new AppError(
            `Для преобразования JSON в ${EDataTypes[outputType]} необходимо указать путь к полю`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return this.asBuffer(value);
      default:
        throw this.unsupported("JSON", outputType);
    }
  }

  private static fromArrayNumbers(
    values: number[],
    config: IConverterTypeConfig,
    outputType: EDataTypes,
  ): unknown {
    switch (outputType) {
      case EDataTypes.ARRAY_NUMBERS:
        return values;
      case EDataTypes.JSON:
        return values;
      case EDataTypes.STRING:
        return JSON.stringify(values);
      case EDataTypes.ARRAY_STRINGS:
        return values.map(String);
      case EDataTypes.NUMBER:
        return this.reduceNumberArray(values, config);
      default:
        throw this.unsupported("ARRAY_NUMBERS", outputType);
    }
  }

  private static reduceNumberArray(
    values: number[],
    config: IConverterTypeConfig,
  ): number {
    const numberConfig = config.inputTypeArrayNumbers?.numberConfig;
    if (!numberConfig) {
      throw new AppError(
        `Не задана конфигурация преобразования массива чисел в число`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    if (values.length === 0) {
      throw new AppError(
        `Нельзя преобразовать пустой массив чисел`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    switch (numberConfig.outputType) {
      case EConverterInputArrayNumbersOutputNumberType.INDEX: {
        const index = numberConfig.index;
        if (index == null || index < 0 || index >= values.length) {
          throw new AppError(
            `Индекс ${index} выходит за границы массива чисел`,
            EAppErrorCodes.DataTypesNotCompatible,
          );
        }
        return values[index];
      }
      case EConverterInputArrayNumbersOutputNumberType.MIN:
        return Math.min(...values);
      case EConverterInputArrayNumbersOutputNumberType.MAX:
        return Math.max(...values);
      case EConverterInputArrayNumbersOutputNumberType.SUM:
        return values.reduce((sum, item) => sum + item, 0);
      case EConverterInputArrayNumbersOutputNumberType.AVG:
        return values.reduce((sum, item) => sum + item, 0) / values.length;
      case EConverterInputArrayNumbersOutputNumberType.MODE:
        return this.mode(values);
      case EConverterInputArrayNumbersOutputNumberType.STDDEV:
        return this.stddev(values);
      default:
        throw new AppError(
          `Неизвестный способ преобразования массива чисел`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static fromArrayStrings(
    values: string[],
    config: IConverterTypeConfig,
    outputType: EDataTypes,
  ): unknown {
    switch (outputType) {
      case EDataTypes.ARRAY_STRINGS:
        return values;
      case EDataTypes.STRING:
        return this.reduceStringArray(values, config);
      case EDataTypes.ARRAY_NUMBERS:
        return this.stringsToNumbers(values, config);
      default:
        throw this.unsupported("ARRAY_STRINGS", outputType);
    }
  }

  private static reduceStringArray(
    values: string[],
    config: IConverterTypeConfig,
  ): string {
    const stringConfig = config.inputTypeArrayStrings?.stringConfig;
    if (!stringConfig) {
      throw new AppError(
        `Не задана конфигурация преобразования массива строк в строку`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    switch (stringConfig.outputType) {
      case EConverterInputArrayStringsOutputStringType.INDEX: {
        const index = stringConfig.index;
        if (index == null || index < 0 || index >= values.length) {
          throw new AppError(
            `Индекс ${index} выходит за границы массива строк`,
            EAppErrorCodes.DataTypesNotCompatible,
          );
        }
        return values[index];
      }
      case EConverterInputArrayStringsOutputStringType.JOIN:
        return values.join(stringConfig.joinConfig?.separator ?? "");
      default:
        throw new AppError(
          `Неизвестный способ преобразования массива строк`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static stringsToNumbers(
    values: string[],
    config: IConverterTypeConfig,
  ): number[] {
    const arrayNumbersConfig = config.inputTypeArrayStrings?.arrayNumbersConfig;
    if (!arrayNumbersConfig) {
      throw new AppError(
        `Не задана конфигурация преобразования массива строк в массив чисел`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const result: number[] = [];
    for (const item of values) {
      const parsed = Number(item);
      if (Number.isFinite(parsed)) {
        result.push(parsed);
        continue;
      }
      if (
        arrayNumbersConfig.onNotNumber ===
        EConverterInputArrayStringsOnNotNumberType.SPECIAL_VALUE
      ) {
        const special = arrayNumbersConfig.specialValueConfig?.value;
        if (special == null || !Number.isFinite(special)) {
          throw new AppError(
            `Не задано запасное число для нечисловых строк`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        result.push(special);
        continue;
      }
    }
    return result;
  }

  private static fromBoolean(value: boolean, outputType: EDataTypes): unknown {
    switch (outputType) {
      case EDataTypes.BOOLEAN:
        return value;
      case EDataTypes.STRING:
        return String(value);
      case EDataTypes.NUMBER:
        return value ? 1 : 0;
      default:
        throw this.unsupported("BOOLEAN", outputType);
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

  private static parseNumber(value: unknown, sourceLabel: string): number {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    const parsed = Number(typeof value === "string" ? value.trim() : value);
    if (!Number.isFinite(parsed) || (typeof value === "string" && value.trim() === "")) {
      throw new AppError(
        `Не удалось преобразовать ${sourceLabel} в число`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private static asNumberArray(value: unknown): number[] {
    if (!Array.isArray(value)) {
      throw new AppError(
        `JSON-значение не является массивом чисел`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return value.map((item) => this.parseNumber(item, "элемент JSON-массива"));
  }

  private static asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      throw new AppError(
        `JSON-значение не является массивом строк`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return value.map((item) => (typeof item === "string" ? item : JSON.stringify(item)));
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
    return Buffer.from(JSON.stringify(value));
  }

  private static mode(values: number[]): number {
    const counts = new Map<number, number>();
    let best = values[0];
    let bestCount = 0;
    for (const value of values) {
      const next = (counts.get(value) ?? 0) + 1;
      counts.set(value, next);
      if (next > bestCount) {
        best = value;
        bestCount = next;
      }
    }
    return best;
  }

  private static stddev(values: number[]): number {
    const mean = values.reduce((sum, item) => sum + item, 0) / values.length;
    const variance =
      values.reduce((sum, item) => sum + (item - mean) ** 2, 0) /
      (values.length > 1 ? values.length - 1 : 1);
    return Math.sqrt(variance);
  }

  private static unsupported(from: string, outputType: EDataTypes): AppError {
    return new AppError(
      `Нельзя преобразовать ${from} в ${EDataTypes[outputType] ?? outputType}`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static asTypeError(error: unknown): ConverterPipelineError {
    if (error instanceof ConverterPipelineError) {
      return error;
    }
    const message =
      error instanceof AppError
        ? error.message
        : error instanceof Error
          ? error.message
          : String(error);
    return new ConverterPipelineError("type", message);
  }
}
