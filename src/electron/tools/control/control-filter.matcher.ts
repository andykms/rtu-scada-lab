import { EDataTypes, IBaseDataType } from "../../types/data-types/base-data-type.type";
import {
  CONTROL_MEDIA_DATA_TYPES,
  IControlFilters,
} from "../../types/services/control/filters/control-filters.type";
import {
  IControlFilterArrayNumbersConfig,
  IControlFilterArrayStringsConfig,
  IControlFilterBooleanConfig,
  IControlFilterBytesConfig,
  IControlFilterMediaConfig,
  IControlFilterNumberConfig,
  IControlFilterStringConfig,
} from "../../types/services/control/filters/control-filter.primitive.type";
import {
  IControlFilterJsonArrayConfig,
  IControlFilterJsonConfig,
  IControlFilterJsonField,
  TControlJsonFieldType,
} from "../../types/services/control/filters/control-filter.json.type";

export class ControlFilterMatcher {
  match(
    data: IBaseDataType<EDataTypes, unknown>,
    filters: IControlFilters,
  ): boolean {
    const native = this.safeNative(data);
    switch (data.dataType) {
      case EDataTypes.NUMBER:
        return this.matchNumber(Number(native), filters.numberConfig);
      case EDataTypes.STRING:
        return this.matchString(String(native ?? ""), filters.stringConfig);
      case EDataTypes.ARRAY_NUMBERS:
        return this.matchArrayNumbers(
          this.asNumberArray(native),
          filters.arrayNumbersConfig,
        );
      case EDataTypes.ARRAY_STRINGS:
        return this.matchArrayStrings(
          this.asStringArray(native),
          filters.arrayStringsConfig,
        );
      case EDataTypes.BYTES:
        return this.matchBytes(data.valueSource, filters.bytesConfig);
      case EDataTypes.BOOLEAN:
        return this.matchBoolean(Boolean(native), filters.booleanConfig);
      case EDataTypes.JSON:
        return this.matchJson(native, filters.jsonConfig);
      default:
        if (CONTROL_MEDIA_DATA_TYPES.includes(data.dataType)) {
          return this.matchMedia(data.valueSource, filters.mediaConfig);
        }
        return true;
    }
  }

  private matchNumber(
    value: number,
    config: IControlFilterNumberConfig | null,
  ): boolean {
    if (!config || Number.isNaN(value)) {
      return config == null;
    }
    if (config.moreThan != null && !(value > config.moreThan)) return false;
    if (config.lessThan != null && !(value < config.lessThan)) return false;
    if (config.moreOrEqualThan != null && !(value >= config.moreOrEqualThan)) {
      return false;
    }
    if (config.lessOrEqualThan != null && !(value <= config.lessOrEqualThan)) {
      return false;
    }
    if (config.equal != null && value !== config.equal) return false;
    return true;
  }

  private matchString(
    value: string,
    config: IControlFilterStringConfig | null,
  ): boolean {
    if (!config) return true;
    if (config.minLength != null && value.length < config.minLength) return false;
    if (config.maxLength != null && value.length > config.maxLength) return false;
    if (config.length != null && value.length !== config.length) return false;
    if (config.regularExpression) {
      try {
        if (!new RegExp(config.regularExpression).test(value)) return false;
      } catch {
        return false;
      }
    }
    return this.matchByteSize(Buffer.byteLength(value), {
      minBytes: config.minBytes,
      maxBytes: config.maxBytes,
      exactBytes: config.exactBytes,
    });
  }

  private matchArrayNumbers(
    values: number[],
    config: IControlFilterArrayNumbersConfig | null,
  ): boolean {
    if (!config) return true;
    if (!this.matchCollectionLength(values.length, config)) return false;
    if (config.maxElement != null && values.some((n) => n > config.maxElement!)) {
      return false;
    }
    if (config.minElement != null && values.some((n) => n < config.minElement!)) {
      return false;
    }
    return this.matchByteSize(Buffer.byteLength(JSON.stringify(values)), {
      minBytes: config.minBytes,
      maxBytes: config.maxBytes,
      exactBytes: config.exactBytes,
    });
  }

  private matchArrayStrings(
    values: string[],
    config: IControlFilterArrayStringsConfig | null,
  ): boolean {
    if (!config) return true;
    if (!this.matchCollectionLength(values.length, config)) return false;
    if (
      config.maxElementLength != null &&
      values.some((s) => s.length > config.maxElementLength!)
    ) {
      return false;
    }
    if (
      config.minElementLength != null &&
      values.some((s) => s.length < config.minElementLength!)
    ) {
      return false;
    }
    if (
      config.exactElementLength != null &&
      values.some((s) => s.length !== config.exactElementLength!)
    ) {
      return false;
    }
    return this.matchByteSize(Buffer.byteLength(JSON.stringify(values)), {
      minBytes: config.minBytes,
      maxBytes: config.maxBytes,
      exactBytes: config.exactBytes,
    });
  }

  private matchBytes(
    buffer: Buffer,
    config: IControlFilterBytesConfig | null,
  ): boolean {
    if (!config) return true;
    return this.matchByteSize(buffer.byteLength, config);
  }

  private matchMedia(
    buffer: Buffer,
    config: IControlFilterMediaConfig | null,
  ): boolean {
    if (!config) return true;
    return this.matchByteSize(buffer.byteLength, {
      minBytes: config.minBytes,
      maxBytes: config.maxBytes,
      exactBytes: null,
    });
  }

  private matchBoolean(
    value: boolean,
    config: IControlFilterBooleanConfig | null,
  ): boolean {
    if (!config || config.value == null) return true;
    return value === config.value;
  }

  private matchJson(
    value: unknown,
    config: IControlFilterJsonConfig | null,
  ): boolean {
    if (!config) return true;
    if (value == null || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    return this.matchJsonFields(value as Record<string, unknown>, config.fields);
  }

  private matchJsonFields(
    record: Record<string, unknown>,
    fields: IControlFilterJsonField[],
  ): boolean {
    for (const field of fields) {
      const present = Object.prototype.hasOwnProperty.call(record, field.fieldName);
      if (!present) {
        if (field.isRequired) return false;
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
    field: IControlFilterJsonField | IControlFilterJsonArrayConfig,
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
    config: IControlFilterJsonArrayConfig | null,
  ): boolean {
    if (!config) return true;
    if (!this.matchCollectionLength(values.length, config)) return false;
    if (
      !this.matchByteSize(Buffer.byteLength(JSON.stringify(values)), {
        minBytes: config.minBytes,
        maxBytes: config.maxBytes,
        exactBytes: config.exactBytes,
      })
    ) {
      return false;
    }
    return values.every((item) => this.matchJsonValue(item, config));
  }

  private isJsonType(value: unknown, type: TControlJsonFieldType): boolean {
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

  private matchCollectionLength(
    length: number,
    config: {
      minLength: number | null;
      maxLength: number | null;
      length: number | null;
    },
  ): boolean {
    if (config.minLength != null && length < config.minLength) return false;
    if (config.maxLength != null && length > config.maxLength) return false;
    if (config.length != null && length !== config.length) return false;
    return true;
  }

  private matchByteSize(
    bytes: number,
    config: {
      minBytes: number | null;
      maxBytes: number | null;
      exactBytes: number | null;
    },
  ): boolean {
    if (config.minBytes != null && bytes < config.minBytes) return false;
    if (config.maxBytes != null && bytes > config.maxBytes) return false;
    if (config.exactBytes != null && bytes !== config.exactBytes) return false;
    return true;
  }

  private safeNative(data: IBaseDataType<EDataTypes, unknown>): unknown {
    try {
      return data.getNativeValue();
    } catch {
      return undefined;
    }
  }

  private asNumberArray(value: unknown): number[] {
    return Array.isArray(value) ? value.map(Number) : [];
  }

  private asStringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.map(String) : [];
  }
}
