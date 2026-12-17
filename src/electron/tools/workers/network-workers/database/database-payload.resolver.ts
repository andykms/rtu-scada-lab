import { IDatabaseQueryValue } from "../../../../types/blocks/network-blocks/database/data-types/database.value.type";
import { IDatabaseUpdateQueryFilter } from "../../../../types/blocks/network-blocks/database/data-types/query-configs/database.update-query-config.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { IInputWorkerData } from "../../../../types/workers/input-data-worker.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  IDatabaseResolvedColumn,
  IDatabaseResolvedFilter,
} from "./database-client.type";

const JSON_PREFIX = "JSON";
const FORBIDDEN_PATH_KEYS = new Set(["__proto__", "prototype", "constructor"]);

export class DatabasePayloadResolver {
  static resolveColumns(
    values: IDatabaseQueryValue[],
    incoming: IInputWorkerData<EDataTypes> | null,
  ): IDatabaseResolvedColumn[] {
    return values.map((value) => ({
      fieldName: value.fieldName,
      value: this.resolveValue(value.value, value.isInsertedFromBlock, incoming),
    }));
  }

  static resolveFilters(
    filters: IDatabaseUpdateQueryFilter[],
    incoming: IInputWorkerData<EDataTypes> | null,
  ): IDatabaseResolvedFilter[] {
    return filters.map((filter) => ({
      fieldName: filter.fieldName,
      filterType: filter.filterType,
      value: this.resolveValue(
        filter.filterValue,
        filter.isInsertedFromBlock,
        incoming,
      ),
      operatorNextFilter: filter.operatorNextFilter,
    }));
  }

  private static resolveValue(
    configured: string,
    fromBlock: boolean,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): unknown {
    if (!fromBlock) {
      return this.parseInline(configured);
    }
    if (!incoming) {
      throw new AppError(
        `Значение поля БД должно прийти из блока, но входные данные отсутствуют`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    return this.readFromPayload(configured, incoming.data);
  }

  private static parseInline(value: string): unknown {
    const trimmed = value.trim();
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return value;
      }
    }
    return value;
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
      if (FORBIDDEN_PATH_KEYS.has(key) || current == null || typeof current !== "object") {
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
