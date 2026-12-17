import {
  IConverterFilterBooleanConfig,
  IConverterFilterJsonConfig,
  IConverterFilterJsonField,
  IConverterFilterJsonFieldArrayConfig,
  IConverterFilterNumberConfig,
  IConverterFilterStringConfig,
  ICoverterFilterConfig,
} from "../../../../types/blocks/internal-blocks/converter/converter.filter-config.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { ConverterNativeReader } from "./converter-native.reader";

export class ConverterFilterMatcher {
  match(
    data: IBaseDataType<EDataTypes, unknown>,
    filters: ICoverterFilterConfig,
  ): boolean {
    switch (data.dataType) {
      case EDataTypes.STRING:
        return this.matchString(
          ConverterNativeReader.asString(data),
          filters.stringTypeConfig ?? null,
        );
      case EDataTypes.NUMBER:
        return this.matchNumber(
          ConverterNativeReader.asNumber(data),
          filters.numberTypeConfig ?? null,
        );
      case EDataTypes.BOOLEAN:
        return this.matchBoolean(
          ConverterNativeReader.asBoolean(data),
          filters.booleanTypeConfig ?? null,
        );
      case EDataTypes.JSON:
        return this.matchJson(
          ConverterNativeReader.asJson(data),
          filters.jsonTypeConfig ?? null,
        );
      default:
        return true;
    }
  }

  private matchString(
    value: string,
    config: IConverterFilterStringConfig | null,
  ): boolean {
    if (!config) {
      return true;
    }
    if (config.minLength != null && value.length < config.minLength) {
      return false;
    }
    if (config.maxLength != null && value.length > config.maxLength) {
      return false;
    }
    if (config.length != null && value.length !== config.length) {
      return false;
    }
    if (config.isNumber) {
      if (value.trim() === "" || !Number.isFinite(Number(value))) {
        return false;
      }
    }
    if (config.regularExpression) {
      try {
        if (!new RegExp(config.regularExpression).test(value)) {
          return false;
        }
      } catch {
        return false;
      }
    }
    return true;
  }

  private matchNumber(
    value: number,
    config: IConverterFilterNumberConfig | null,
  ): boolean {
    if (!config || Number.isNaN(value)) {
      return config == null;
    }
    if (config.moreThan != null && !(value > config.moreThan)) {
      return false;
    }
    if (config.lessThan != null && !(value < config.lessThan)) {
      return false;
    }
    if (config.moreOrEqualThan != null && !(value >= config.moreOrEqualThan)) {
      return false;
    }
    if (config.lessOrEqualThan != null && !(value <= config.lessOrEqualThan)) {
      return false;
    }
    if (config.equal != null && value !== config.equal) {
      return false;
    }
    if (config.notEqual != null && value === config.notEqual) {
      return false;
    }
    return true;
  }

  private matchBoolean(
    value: boolean,
    config: IConverterFilterBooleanConfig | null,
  ): boolean {
    if (!config || config.value == null) {
      return true;
    }
    return value === config.value;
  }

  private matchJson(
    value: unknown,
    config: IConverterFilterJsonConfig | null,
  ): boolean {
    if (!config) {
      return true;
    }
    if (value == null || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    return this.matchJsonFields(value as Record<string, unknown>, config.fields);
  }

  private matchJsonFields(
    record: Record<string, unknown>,
    fields: IConverterFilterJsonField[],
  ): boolean {
    for (const field of fields) {
      const present = Object.prototype.hasOwnProperty.call(record, field.fieldName);
      if (!present) {
        if (field.isRequired) {
          return false;
        }
        continue;
      }
      if (!this.matchJsonValue(record[field.fieldName], field)) {
        return false;
      }
    }
    return true;
  }

  private matchJsonValue(
    value: unknown,
    field: IConverterFilterJsonField | IConverterFilterJsonFieldArrayConfig,
  ): boolean {
    if (!this.isJsonType(value, field.type)) {
      return false;
    }
    switch (field.type) {
      case EDataTypes.STRING:
        return this.matchString(String(value), field.stringTypeConfig ?? null);
      case EDataTypes.NUMBER:
        return this.matchNumber(Number(value), field.numberTypeConfig ?? null);
      case EDataTypes.BOOLEAN:
        return this.matchBoolean(Boolean(value), field.booleanTypeConfig ?? null);
      case EDataTypes.JSON:
        return this.matchJson(value, field.jsonTypeConfig ?? null);
      case EDataTypes.ARRAY_ANY:
        return this.matchJsonArray(
          value as unknown[],
          field.arrayAnyTypeConfig ?? null,
        );
      default:
        return true;
    }
  }

  private matchJsonArray(
    values: unknown[],
    config: IConverterFilterJsonFieldArrayConfig | null,
  ): boolean {
    if (!config) {
      return true;
    }
    const { minLength, maxLength, length } = config.filters;
    if (minLength != null && values.length < minLength) {
      return false;
    }
    if (maxLength != null && values.length > maxLength) {
      return false;
    }
    if (length != null && values.length !== length) {
      return false;
    }
    return values.every((item) => this.matchJsonValue(item, config));
  }

  private isJsonType(
    value: unknown,
    type: IConverterFilterJsonField["type"],
  ): boolean {
    switch (type) {
      case EDataTypes.STRING:
        return typeof value === "string";
      case EDataTypes.NUMBER:
        return typeof value === "number" && !Number.isNaN(value);
      case EDataTypes.BOOLEAN:
        return typeof value === "boolean";
      case EDataTypes.JSON:
        return value != null && typeof value === "object" && !Array.isArray(value);
      case EDataTypes.ARRAY_ANY:
        return Array.isArray(value);
      default:
        return false;
    }
  }
}
