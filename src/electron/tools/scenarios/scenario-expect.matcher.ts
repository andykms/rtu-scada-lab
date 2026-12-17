import { EAppErrorCodes } from "../../classes/app-error/app-error-codes";
import { EDataTypes, IBaseDataType } from "../../types/data-types/base-data-type.type";
import { EScenarioArrayNumbersFilterKind, IScenarioArrayNumbersFilter } from "../../types/scanarios/expect/filters/scenario-array-numbers-filter.type";
import { EScenarioArrayStringsFilterKind, IScenarioArrayStringsFilter } from "../../types/scanarios/expect/filters/scenario-array-strings-filter.type";
import { EScenarioBooleanFilterKind, IScenarioBooleanFilter } from "../../types/scanarios/expect/filters/scenario-boolean-filter.type";
import { EScenarioBytesFilterKind, IScenarioBytesFilter } from "../../types/scanarios/expect/filters/scenario-bytes-filter.type";
import { EScenarioMediaFilterKind, IScenarioMediaFilter } from "../../types/scanarios/expect/filters/scenario-media-filter.type";
import {
  EScenarioArrayAnyFilterKind,
  IScenarioArrayAnyFilter,
  IScenarioJsonField,
  TScenarioArrayAnyIndexElementType,
} from "../../types/scanarios/expect/filters/scenario-nested-filters.type";
import { EScenarioNumberFilterKind, IScenarioNumberFilter } from "../../types/scanarios/expect/filters/scenario-number-filter.type";
import { EScenarioStringFilterKind, IScenarioStringFilter } from "../../types/scanarios/expect/filters/scenario-string-filter.type";
import { IScenarioTypedDataFilters } from "../../types/scanarios/expect/filters/scenario-typed-data-filters.type";
import { EScenarioBlockReceivedCheckKind } from "../../types/scanarios/expect/scenario-block-received-check-kind.type";
import { IScenarioErrorExpect } from "../../types/scanarios/expect/scenario-error-expect.type";
import {
  EScenarioBlockErrorReason,
  EScenarioErrorScope,
  EScenarioGlobalErrorReason,
} from "../../types/scanarios/expect/scenario-error-reason.type";
import { EScenarioExpectConditionKind } from "../../types/scanarios/expect/scenario-expect-condition-kind.type";
import { IScenarioExpectCondition } from "../../types/scanarios/expect/scenario-expect-condition.type";
import { EScenarioLogicalOperator } from "../../types/scanarios/expect/scenario-logical-operator.type";
import { IScenarioExpectAction } from "../../types/scanarios/expect/scenario-expect-action.type";
import { EWorkerStatus } from "../../types/workers/worker-statuses.type";
import { IQueueWorker } from "../../types/message-queue/queue-worker.type";
import { ScenarioRunSession } from "./scenario-run.session";

const TYPE_ERROR_CODES = new Set<EAppErrorCodes>([
  EAppErrorCodes.DataTypesNotCompatible,
  EAppErrorCodes.BlockNotAcceptData,
]);

const CONNECTION_ERROR_CODES = new Set<EAppErrorCodes>([
  EAppErrorCodes.NetworkConnectionFailed,
  EAppErrorCodes.ClientTeminatedConnection,
  EAppErrorCodes.PortAlreadyUsed,
]);

export class ScenarioExpectMatcher {
  constructor(private readonly workers: IQueueWorker[] = []) {}

  match(expect: IScenarioExpectAction, session: ScenarioRunSession): boolean {
    const conditions = expect.conditions ?? [];
    if (conditions.length === 0) {
      return true;
    }
    let acc = this.matchCondition(conditions[0], session);
    for (let i = 1; i < conditions.length; i++) {
      const current = this.matchCondition(conditions[i], session);
      const op = conditions[i].operatorBefore ?? EScenarioLogicalOperator.AND;
      acc =
        op === EScenarioLogicalOperator.OR ? acc || current : acc && current;
    }
    return acc;
  }

  private matchCondition(
    condition: IScenarioExpectCondition,
    session: ScenarioRunSession,
  ): boolean {
    const raw =
      condition.kind === EScenarioExpectConditionKind.ERROR_OCCURRED
        ? this.matchError(condition.errorOccurred, session)
        : this.matchReceived(condition, session);
    return condition.negate ? !raw : raw;
  }

  private matchReceived(
    condition: IScenarioExpectCondition,
    session: ScenarioRunSession,
  ): boolean {
    const spec = condition.blockReceived;
    if (!spec) {
      return false;
    }
    const received = session.receivedOf(spec.blockId);
    switch (spec.checkKind) {
      case EScenarioBlockReceivedCheckKind.ORDER: {
        const order = spec.order && spec.order > 0 ? spec.order : 1;
        return received[order - 1] != null;
      }
      case EScenarioBlockReceivedCheckKind.TYPED:
        return received.some((item) =>
          this.matchTyped(item.data, spec.typedFilters),
        );
      case EScenarioBlockReceivedCheckKind.ANY:
      default:
        return received.length > 0;
    }
  }

  private matchError(
    spec: IScenarioErrorExpect | null,
    session: ScenarioRunSession,
  ): boolean {
    if (!spec) {
      return false;
    }
    if (spec.scope === EScenarioErrorScope.GLOBAL) {
      if (spec.globalReason === EScenarioGlobalErrorReason.APP_STOPPED) {
        return (
          this.workers.length > 0 &&
          this.workers.every((worker) => worker.status === EWorkerStatus.STOPPED)
        );
      }
      return session.errors.length > 0;
    }
    const blockIds = spec.blockIds ?? [];
    return blockIds.some((blockId) =>
      session.errorsOf(blockId).some((item) =>
        this.matchBlockReason(item.error.code, spec.blockReason),
      ),
    );
  }

  private matchBlockReason(
    code: EAppErrorCodes,
    reason: EScenarioBlockErrorReason | null,
  ): boolean {
    if (reason == null) {
      return true;
    }
    if (reason === EScenarioBlockErrorReason.TYPE_ERROR) {
      return TYPE_ERROR_CODES.has(code);
    }
    return CONNECTION_ERROR_CODES.has(code);
  }

  private matchTyped(
    data: IBaseDataType<EDataTypes, unknown>,
    filters: IScenarioTypedDataFilters | null,
  ): boolean {
    if (!filters) {
      return true;
    }
    if (data.dataType !== filters.dataType) {
      return false;
    }
    const native = this.safeNative(data);
    switch (filters.dataType) {
      case EDataTypes.NUMBER:
        return this.everyNumber(Number(native), filters.numberFilters);
      case EDataTypes.STRING:
        return this.everyString(String(native ?? ""), filters.stringFilters);
      case EDataTypes.ARRAY_NUMBERS:
        return this.everyArrayNumbers(this.asNumbers(native), filters.arrayNumbersFilters);
      case EDataTypes.ARRAY_STRINGS:
        return this.everyArrayStrings(this.asStrings(native), filters.arrayStringsFilters);
      case EDataTypes.BYTES:
        return this.everyBytes(this.asBuffer(native, data.valueSource), filters.bytesFilters);
      case EDataTypes.BOOLEAN:
        return this.everyBoolean(Boolean(native), filters.booleanFilters);
      case EDataTypes.JSON:
        return this.everyJsonFields(native, filters.jsonFields);
      case EDataTypes.ARRAY_ANY:
        return this.everyArrayAny(this.asArray(native), filters.arrayAnyFilters);
      default:
        return this.everyMedia(data.valueSource, filters.mediaFilters);
    }
  }

  private everyNumber(
    value: number,
    filters: IScenarioNumberFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchNumber(value, filter));
  }

  private matchNumber(value: number, filter: IScenarioNumberFilter): boolean {
    const operand = filter.value;
    switch (filter.kind) {
      case EScenarioNumberFilterKind.MORE_THAN:
        return operand != null && value > operand;
      case EScenarioNumberFilterKind.LESS_THAN:
        return operand != null && value < operand;
      case EScenarioNumberFilterKind.MORE_OR_EQUAL:
        return operand != null && value >= operand;
      case EScenarioNumberFilterKind.LESS_OR_EQUAL:
        return operand != null && value <= operand;
      case EScenarioNumberFilterKind.EQUAL:
        return operand != null && value === operand;
      case EScenarioNumberFilterKind.NOT_EQUAL:
        return operand != null && value !== operand;
      case EScenarioNumberFilterKind.EVEN:
        return value % 2 === 0;
      case EScenarioNumberFilterKind.ODD:
        return value % 2 !== 0;
      case EScenarioNumberFilterKind.INTEGER:
        return Number.isInteger(value);
      case EScenarioNumberFilterKind.NOT_INTEGER:
        return !Number.isInteger(value);
      case EScenarioNumberFilterKind.DIVISIBLE_BY:
        return operand != null && operand !== 0 && value % operand === 0;
      default:
        return false;
    }
  }

  private everyString(
    value: string,
    filters: IScenarioStringFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchString(value, filter));
  }

  private matchString(value: string, filter: IScenarioStringFilter): boolean {
    switch (filter.kind) {
      case EScenarioStringFilterKind.EQUAL:
        return value === (filter.stringValue ?? "");
      case EScenarioStringFilterKind.NOT_EQUAL:
        return value !== (filter.stringValue ?? "");
      case EScenarioStringFilterKind.LENGTH_MORE_THAN:
        return filter.numberValue != null && value.length > filter.numberValue;
      case EScenarioStringFilterKind.LENGTH_LESS_THAN:
        return filter.numberValue != null && value.length < filter.numberValue;
      case EScenarioStringFilterKind.LENGTH_EXACT:
        return filter.numberValue != null && value.length === filter.numberValue;
      case EScenarioStringFilterKind.REGEX:
        return this.testRegex(value, filter.stringValue);
      default:
        return false;
    }
  }

  private everyArrayNumbers(
    values: number[],
    filters: IScenarioArrayNumbersFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchArrayNumbers(values, filter));
  }

  private matchArrayNumbers(
    values: number[],
    filter: IScenarioArrayNumbersFilter,
  ): boolean {
    const expected = filter.arrayValue ?? [];
    const n = filter.numberValue;
    const at = filter.index != null ? values[filter.index] : undefined;
    switch (filter.kind) {
      case EScenarioArrayNumbersFilterKind.EQUAL:
        return this.sameNumbers(values, expected);
      case EScenarioArrayNumbersFilterKind.NOT_EQUAL:
        return !this.sameNumbers(values, expected);
      case EScenarioArrayNumbersFilterKind.LENGTH_MORE_THAN:
        return n != null && values.length > n;
      case EScenarioArrayNumbersFilterKind.LENGTH_LESS_THAN:
        return n != null && values.length < n;
      case EScenarioArrayNumbersFilterKind.LENGTH_EXACT:
        return n != null && values.length === n;
      case EScenarioArrayNumbersFilterKind.CONTAINS:
        return n != null && values.includes(n);
      case EScenarioArrayNumbersFilterKind.NOT_CONTAINS:
        return n != null && !values.includes(n);
      case EScenarioArrayNumbersFilterKind.EVERY_MORE_THAN:
        return n != null && values.every((item) => item > n);
      case EScenarioArrayNumbersFilterKind.EVERY_LESS_THAN:
        return n != null && values.every((item) => item < n);
      case EScenarioArrayNumbersFilterKind.EVERY_MORE_OR_EQUAL:
        return n != null && values.every((item) => item >= n);
      case EScenarioArrayNumbersFilterKind.EVERY_LESS_OR_EQUAL:
        return n != null && values.every((item) => item <= n);
      case EScenarioArrayNumbersFilterKind.INDEX_MORE_THAN:
        return at != null && n != null && at > n;
      case EScenarioArrayNumbersFilterKind.INDEX_LESS_THAN:
        return at != null && n != null && at < n;
      case EScenarioArrayNumbersFilterKind.SUM_MORE_THAN:
        return n != null && this.sum(values) > n;
      case EScenarioArrayNumbersFilterKind.SUM_LESS_THAN:
        return n != null && this.sum(values) < n;
      case EScenarioArrayNumbersFilterKind.AVERAGE_MORE_THAN:
        return n != null && values.length > 0 && this.sum(values) / values.length > n;
      case EScenarioArrayNumbersFilterKind.AVERAGE_LESS_THAN:
        return n != null && values.length > 0 && this.sum(values) / values.length < n;
      case EScenarioArrayNumbersFilterKind.MEDIAN_MORE_THAN:
        return n != null && this.median(values) > n;
      case EScenarioArrayNumbersFilterKind.MEDIAN_LESS_THAN:
        return n != null && this.median(values) < n;
      default:
        return false;
    }
  }

  private everyArrayStrings(
    values: string[],
    filters: IScenarioArrayStringsFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchArrayStrings(values, filter));
  }

  private matchArrayStrings(
    values: string[],
    filter: IScenarioArrayStringsFilter,
  ): boolean {
    const expected = filter.arrayValue ?? [];
    const n = filter.numberValue;
    const at = filter.index != null ? values[filter.index] : undefined;
    switch (filter.kind) {
      case EScenarioArrayStringsFilterKind.EQUAL:
        return this.sameStrings(values, expected);
      case EScenarioArrayStringsFilterKind.NOT_EQUAL:
        return !this.sameStrings(values, expected);
      case EScenarioArrayStringsFilterKind.LENGTH_MORE_THAN:
        return n != null && values.length > n;
      case EScenarioArrayStringsFilterKind.LENGTH_LESS_THAN:
        return n != null && values.length < n;
      case EScenarioArrayStringsFilterKind.LENGTH_EXACT:
        return n != null && values.length === n;
      case EScenarioArrayStringsFilterKind.CONTAINS:
        return filter.stringValue != null && values.includes(filter.stringValue);
      case EScenarioArrayStringsFilterKind.INDEX_EQUAL:
        return at != null && at === (filter.stringValue ?? "");
      case EScenarioArrayStringsFilterKind.INDEX_LENGTH_MORE_THAN:
        return at != null && n != null && at.length > n;
      case EScenarioArrayStringsFilterKind.INDEX_LENGTH_LESS_THAN:
        return at != null && n != null && at.length < n;
      case EScenarioArrayStringsFilterKind.INDEX_LENGTH_EXACT:
        return at != null && n != null && at.length === n;
      case EScenarioArrayStringsFilterKind.INDEX_REGEX:
        return at != null && this.testRegex(at, filter.stringValue);
      default:
        return false;
    }
  }

  private everyBytes(
    value: Buffer,
    filters: IScenarioBytesFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchBytes(value, filter));
  }

  private matchBytes(value: Buffer, filter: IScenarioBytesFilter): boolean {
    const asString = value.toString();
    switch (filter.kind) {
      case EScenarioBytesFilterKind.EQUAL:
        return value.equals(Buffer.from(filter.base64Value ?? "", "base64"));
      case EScenarioBytesFilterKind.NOT_EQUAL:
        return !value.equals(Buffer.from(filter.base64Value ?? "", "base64"));
      case EScenarioBytesFilterKind.SIZE_EQUAL:
        return filter.numberValue != null && value.byteLength === filter.numberValue;
      case EScenarioBytesFilterKind.SIZE_MORE_THAN:
        return filter.numberValue != null && value.byteLength > filter.numberValue;
      case EScenarioBytesFilterKind.SIZE_LESS_THAN:
        return filter.numberValue != null && value.byteLength < filter.numberValue;
      case EScenarioBytesFilterKind.AS_STRING_LENGTH_EXACT:
        return filter.numberValue != null && asString.length === filter.numberValue;
      case EScenarioBytesFilterKind.AS_STRING_LENGTH_MORE_THAN:
        return filter.numberValue != null && asString.length > filter.numberValue;
      case EScenarioBytesFilterKind.AS_STRING_LENGTH_LESS_THAN:
        return filter.numberValue != null && asString.length < filter.numberValue;
      case EScenarioBytesFilterKind.AS_STRING_REGEX:
        return this.testRegex(asString, filter.stringValue);
      default:
        return false;
    }
  }

  private everyBoolean(
    value: boolean,
    filters: IScenarioBooleanFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) =>
      filter.kind === EScenarioBooleanFilterKind.EQUAL_TRUE ? value : !value,
    );
  }

  private everyMedia(
    value: Buffer,
    filters: IScenarioMediaFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => {
      switch (filter.kind) {
        case EScenarioMediaFilterKind.SIZE_MORE_THAN:
          return value.byteLength > filter.bytes;
        case EScenarioMediaFilterKind.SIZE_LESS_THAN:
          return value.byteLength < filter.bytes;
        case EScenarioMediaFilterKind.SIZE_EXACT:
          return value.byteLength === filter.bytes;
        default:
          return false;
      }
    });
  }

  private everyJsonFields(
    value: unknown,
    fields: IScenarioJsonField[] | null,
  ): boolean {
    if (!fields || fields.length === 0) {
      return true;
    }
    if (value == null || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    const record = value as Record<string, unknown>;
    return fields.every((field) => this.matchJsonField(record, field));
  }

  private matchJsonField(
    record: Record<string, unknown>,
    field: IScenarioJsonField,
  ): boolean {
    const present = Object.prototype.hasOwnProperty.call(record, field.fieldName);
    if (!present) {
      return !field.isRequired;
    }
    const value = record[field.fieldName];
    if (!this.isType(value, field.type)) {
      return false;
    }
    switch (field.type) {
      case EDataTypes.STRING:
        return this.everyString(String(value), field.stringFilters);
      case EDataTypes.NUMBER:
        return this.everyNumber(Number(value), field.numberFilters);
      case EDataTypes.ARRAY_NUMBERS:
        return this.everyArrayNumbers(this.asNumbers(value), field.arrayNumbersFilters);
      case EDataTypes.BOOLEAN:
        return this.everyBoolean(Boolean(value), field.booleanFilters);
      case EDataTypes.BYTES:
        return this.everyBytes(this.asBuffer(value, Buffer.alloc(0)), field.bytesFilters);
      case EDataTypes.ARRAY_ANY:
        return this.everyArrayAny(this.asArray(value), field.arrayAnyFilters);
      case EDataTypes.JSON:
        return this.everyJsonFields(value, field.jsonFields);
      default:
        return true;
    }
  }

  private everyArrayAny(
    values: unknown[],
    filters: IScenarioArrayAnyFilter[] | null,
  ): boolean {
    return (filters ?? []).every((filter) => this.matchArrayAny(values, filter));
  }

  private matchArrayAny(
    values: unknown[],
    filter: IScenarioArrayAnyFilter,
  ): boolean {
    switch (filter.kind) {
      case EScenarioArrayAnyFilterKind.LENGTH_EXACT:
        return filter.numberValue != null && values.length === filter.numberValue;
      case EScenarioArrayAnyFilterKind.LENGTH_MORE_THAN:
        return filter.numberValue != null && values.length > filter.numberValue;
      case EScenarioArrayAnyFilterKind.LENGTH_LESS_THAN:
        return filter.numberValue != null && values.length < filter.numberValue;
      case EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE: {
        if (filter.index == null || filter.elementType == null) {
          return false;
        }
        const item = values[filter.index];
        if (!this.isType(item, filter.elementType)) {
          return false;
        }
        return this.matchArrayAnyElement(item, filter);
      }
      default:
        return false;
    }
  }

  private matchArrayAnyElement(
    value: unknown,
    filter: IScenarioArrayAnyFilter,
  ): boolean {
    switch (filter.elementType) {
      case EDataTypes.NUMBER:
        return this.everyNumber(Number(value), filter.numberFilters);
      case EDataTypes.STRING:
        return this.everyString(String(value), filter.stringFilters);
      case EDataTypes.ARRAY_NUMBERS:
        return this.everyArrayNumbers(this.asNumbers(value), filter.arrayNumbersFilters);
      case EDataTypes.ARRAY_STRINGS:
        return this.everyArrayStrings(this.asStrings(value), filter.arrayStringsFilters);
      case EDataTypes.BOOLEAN:
        return this.everyBoolean(Boolean(value), filter.booleanFilters);
      case EDataTypes.ARRAY_ANY:
        return this.everyArrayAny(this.asArray(value), filter.arrayAnyFilters);
      case EDataTypes.JSON:
        return this.everyJsonFields(value, filter.jsonFields);
      default:
        return true;
    }
  }

  private isType(value: unknown, type: TScenarioArrayAnyIndexElementType | EDataTypes): boolean {
    switch (type) {
      case EDataTypes.STRING:
        return typeof value === "string";
      case EDataTypes.NUMBER:
        return typeof value === "number" && !Number.isNaN(value);
      case EDataTypes.BOOLEAN:
        return typeof value === "boolean";
      case EDataTypes.BYTES:
        return Buffer.isBuffer(value);
      case EDataTypes.ARRAY_NUMBERS:
        return Array.isArray(value) && value.every((item) => typeof item === "number");
      case EDataTypes.ARRAY_STRINGS:
        return Array.isArray(value) && value.every((item) => typeof item === "string");
      case EDataTypes.ARRAY_ANY:
        return Array.isArray(value);
      case EDataTypes.JSON:
        return value != null && typeof value === "object" && !Array.isArray(value);
      default:
        return false;
    }
  }

  private testRegex(value: string, source: string | null): boolean {
    if (!source) {
      return false;
    }
    try {
      return new RegExp(source).test(value);
    } catch {
      return false;
    }
  }

  private sameNumbers(left: number[], right: number[]): boolean {
    return left.length === right.length && left.every((item, i) => item === right[i]);
  }

  private sameStrings(left: string[], right: string[]): boolean {
    return left.length === right.length && left.every((item, i) => item === right[i]);
  }

  private sum(values: number[]): number {
    return values.reduce((acc, item) => acc + item, 0);
  }

  private median(values: number[]): number {
    if (values.length === 0) {
      return Number.NaN;
    }
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  private safeNative(data: IBaseDataType<EDataTypes, unknown>): unknown {
    try {
      return data.getNativeValue();
    } catch {
      return undefined;
    }
  }

  private asNumbers(value: unknown): number[] {
    return Array.isArray(value) ? value.map(Number) : [];
  }

  private asStrings(value: unknown): string[] {
    return Array.isArray(value) ? value.map(String) : [];
  }

  private asArray(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
  }

  private asBuffer(value: unknown, fallback: Buffer): Buffer {
    if (Buffer.isBuffer(value)) {
      return value;
    }
    if (typeof value === "string") {
      return Buffer.from(value, "base64");
    }
    return fallback;
  }
}
