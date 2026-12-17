import { FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { EDataTypes } from '../../../../../../../electron/types/data-types/base-data-type.type';
import {
  EScenarioNumberFilterKind,
  type IScenarioNumberFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-number-filter.type';
import {
  EScenarioStringFilterKind,
  type IScenarioStringFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-string-filter.type';
import {
  EScenarioArrayNumbersFilterKind,
  type IScenarioArrayNumbersFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-array-numbers-filter.type';
import {
  EScenarioArrayStringsFilterKind,
  type IScenarioArrayStringsFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-array-strings-filter.type';
import {
  EScenarioBytesFilterKind,
  type IScenarioBytesFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-bytes-filter.type';
import {
  EScenarioBooleanFilterKind,
  type IScenarioBooleanFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-boolean-filter.type';
import {
  EScenarioMediaFilterKind,
  type IScenarioMediaFilter,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-media-filter.type';
import {
  EScenarioArrayAnyFilterKind,
  type IScenarioArrayAnyFilter,
  type IScenarioJsonField,
  type TScenarioArrayAnyIndexElementType,
  type TScenarioJsonFieldDataType,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-nested-filters.type';
import type { IScenarioTypedDataFilters } from '../../../../../../../electron/types/scanarios/expect/filters/scenario-typed-data-filters.type';

/** Data types that use the flat scalar/list filter editor (not JSON / ARRAY_ANY trees). */
export type TScenarioListFilterDataType =
  | EDataTypes.NUMBER
  | EDataTypes.STRING
  | EDataTypes.ARRAY_NUMBERS
  | EDataTypes.ARRAY_STRINGS
  | EDataTypes.BYTES
  | EDataTypes.BOOLEAN
  | EDataTypes.IMAGE
  | EDataTypes.VIDEO
  | EDataTypes.AUDIO
  | EDataTypes.PDF
  | EDataTypes.ANY_FILE;

export const JSON_FIELD_TYPE_VARIANTS: TScenarioJsonFieldDataType[] = [
  EDataTypes.STRING,
  EDataTypes.NUMBER,
  EDataTypes.ARRAY_NUMBERS,
  EDataTypes.BOOLEAN,
  EDataTypes.BYTES,
  EDataTypes.ARRAY_ANY,
  EDataTypes.JSON,
];

export const ARRAY_ANY_ELEMENT_TYPE_VARIANTS: TScenarioArrayAnyIndexElementType[] = [
  EDataTypes.NUMBER,
  EDataTypes.STRING,
  EDataTypes.ARRAY_NUMBERS,
  EDataTypes.ARRAY_STRINGS,
  EDataTypes.BOOLEAN,
  EDataTypes.ARRAY_ANY,
  EDataTypes.JSON,
];

export const NUMBER_FILTER_KINDS = Object.values(EScenarioNumberFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioNumberFilterKind[];

export const STRING_FILTER_KINDS = Object.values(EScenarioStringFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioStringFilterKind[];

export const ARRAY_NUMBERS_FILTER_KINDS = Object.values(
  EScenarioArrayNumbersFilterKind,
).filter((v) => typeof v === 'number') as EScenarioArrayNumbersFilterKind[];

export const ARRAY_STRINGS_FILTER_KINDS = Object.values(
  EScenarioArrayStringsFilterKind,
).filter((v) => typeof v === 'number') as EScenarioArrayStringsFilterKind[];

export const BYTES_FILTER_KINDS = Object.values(EScenarioBytesFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioBytesFilterKind[];

export const BOOLEAN_FILTER_KINDS = Object.values(EScenarioBooleanFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioBooleanFilterKind[];

export const MEDIA_FILTER_KINDS = Object.values(EScenarioMediaFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioMediaFilterKind[];

export const ARRAY_ANY_FILTER_KINDS = Object.values(EScenarioArrayAnyFilterKind).filter(
  (v) => typeof v === 'number',
) as EScenarioArrayAnyFilterKind[];

const NUMBER_KIND_LABEL: Record<EScenarioNumberFilterKind, string> = {
  [EScenarioNumberFilterKind.MORE_THAN]: 'scFilterNumMoreThan',
  [EScenarioNumberFilterKind.LESS_THAN]: 'scFilterNumLessThan',
  [EScenarioNumberFilterKind.MORE_OR_EQUAL]: 'scFilterNumMoreOrEqual',
  [EScenarioNumberFilterKind.LESS_OR_EQUAL]: 'scFilterNumLessOrEqual',
  [EScenarioNumberFilterKind.EQUAL]: 'scFilterNumEqual',
  [EScenarioNumberFilterKind.NOT_EQUAL]: 'scFilterNumNotEqual',
  [EScenarioNumberFilterKind.EVEN]: 'scFilterNumEven',
  [EScenarioNumberFilterKind.ODD]: 'scFilterNumOdd',
  [EScenarioNumberFilterKind.INTEGER]: 'scFilterNumInteger',
  [EScenarioNumberFilterKind.NOT_INTEGER]: 'scFilterNumNotInteger',
  [EScenarioNumberFilterKind.DIVISIBLE_BY]: 'scFilterNumDivisibleBy',
};

const STRING_KIND_LABEL: Record<EScenarioStringFilterKind, string> = {
  [EScenarioStringFilterKind.EQUAL]: 'scFilterStrEqual',
  [EScenarioStringFilterKind.NOT_EQUAL]: 'scFilterStrNotEqual',
  [EScenarioStringFilterKind.LENGTH_MORE_THAN]: 'scFilterStrLenMore',
  [EScenarioStringFilterKind.LENGTH_LESS_THAN]: 'scFilterStrLenLess',
  [EScenarioStringFilterKind.LENGTH_EXACT]: 'scFilterStrLenExact',
  [EScenarioStringFilterKind.REGEX]: 'scFilterStrRegex',
};

const ARR_NUM_KIND_LABEL: Record<EScenarioArrayNumbersFilterKind, string> = {
  [EScenarioArrayNumbersFilterKind.EQUAL]: 'scFilterArrNumEqual',
  [EScenarioArrayNumbersFilterKind.NOT_EQUAL]: 'scFilterArrNumNotEqual',
  [EScenarioArrayNumbersFilterKind.LENGTH_MORE_THAN]: 'scFilterArrLenMore',
  [EScenarioArrayNumbersFilterKind.LENGTH_LESS_THAN]: 'scFilterArrLenLess',
  [EScenarioArrayNumbersFilterKind.LENGTH_EXACT]: 'scFilterArrLenExact',
  [EScenarioArrayNumbersFilterKind.CONTAINS]: 'scFilterArrNumContains',
  [EScenarioArrayNumbersFilterKind.NOT_CONTAINS]: 'scFilterArrNumNotContains',
  [EScenarioArrayNumbersFilterKind.EVERY_MORE_THAN]: 'scFilterArrNumEveryMore',
  [EScenarioArrayNumbersFilterKind.EVERY_LESS_THAN]: 'scFilterArrNumEveryLess',
  [EScenarioArrayNumbersFilterKind.EVERY_MORE_OR_EQUAL]: 'scFilterArrNumEveryMoreEq',
  [EScenarioArrayNumbersFilterKind.EVERY_LESS_OR_EQUAL]: 'scFilterArrNumEveryLessEq',
  [EScenarioArrayNumbersFilterKind.INDEX_MORE_THAN]: 'scFilterArrNumIndexMore',
  [EScenarioArrayNumbersFilterKind.INDEX_LESS_THAN]: 'scFilterArrNumIndexLess',
  [EScenarioArrayNumbersFilterKind.SUM_MORE_THAN]: 'scFilterArrNumSumMore',
  [EScenarioArrayNumbersFilterKind.SUM_LESS_THAN]: 'scFilterArrNumSumLess',
  [EScenarioArrayNumbersFilterKind.AVERAGE_MORE_THAN]: 'scFilterArrNumAvgMore',
  [EScenarioArrayNumbersFilterKind.AVERAGE_LESS_THAN]: 'scFilterArrNumAvgLess',
  [EScenarioArrayNumbersFilterKind.MEDIAN_MORE_THAN]: 'scFilterArrNumMedMore',
  [EScenarioArrayNumbersFilterKind.MEDIAN_LESS_THAN]: 'scFilterArrNumMedLess',
};

const ARR_STR_KIND_LABEL: Record<EScenarioArrayStringsFilterKind, string> = {
  [EScenarioArrayStringsFilterKind.EQUAL]: 'scFilterArrStrEqual',
  [EScenarioArrayStringsFilterKind.NOT_EQUAL]: 'scFilterArrStrNotEqual',
  [EScenarioArrayStringsFilterKind.LENGTH_MORE_THAN]: 'scFilterArrLenMore',
  [EScenarioArrayStringsFilterKind.LENGTH_LESS_THAN]: 'scFilterArrLenLess',
  [EScenarioArrayStringsFilterKind.LENGTH_EXACT]: 'scFilterArrLenExact',
  [EScenarioArrayStringsFilterKind.CONTAINS]: 'scFilterArrStrContains',
  [EScenarioArrayStringsFilterKind.INDEX_EQUAL]: 'scFilterArrStrIndexEqual',
  [EScenarioArrayStringsFilterKind.INDEX_LENGTH_MORE_THAN]: 'scFilterArrStrIndexLenMore',
  [EScenarioArrayStringsFilterKind.INDEX_LENGTH_LESS_THAN]: 'scFilterArrStrIndexLenLess',
  [EScenarioArrayStringsFilterKind.INDEX_LENGTH_EXACT]: 'scFilterArrStrIndexLenExact',
  [EScenarioArrayStringsFilterKind.INDEX_REGEX]: 'scFilterArrStrIndexRegex',
};

const BYTES_KIND_LABEL: Record<EScenarioBytesFilterKind, string> = {
  [EScenarioBytesFilterKind.EQUAL]: 'scFilterBytesEqual',
  [EScenarioBytesFilterKind.NOT_EQUAL]: 'scFilterBytesNotEqual',
  [EScenarioBytesFilterKind.SIZE_EQUAL]: 'scFilterBytesSizeEqual',
  [EScenarioBytesFilterKind.SIZE_MORE_THAN]: 'scFilterBytesSizeMore',
  [EScenarioBytesFilterKind.SIZE_LESS_THAN]: 'scFilterBytesSizeLess',
  [EScenarioBytesFilterKind.AS_STRING_LENGTH_EXACT]: 'scFilterBytesAsStrLenExact',
  [EScenarioBytesFilterKind.AS_STRING_LENGTH_MORE_THAN]: 'scFilterBytesAsStrLenMore',
  [EScenarioBytesFilterKind.AS_STRING_LENGTH_LESS_THAN]: 'scFilterBytesAsStrLenLess',
  [EScenarioBytesFilterKind.AS_STRING_REGEX]: 'scFilterBytesAsStrRegex',
};

const BOOLEAN_KIND_LABEL: Record<EScenarioBooleanFilterKind, string> = {
  [EScenarioBooleanFilterKind.EQUAL_TRUE]: 'scFilterBoolTrue',
  [EScenarioBooleanFilterKind.EQUAL_FALSE]: 'scFilterBoolFalse',
};

const MEDIA_KIND_LABEL: Record<EScenarioMediaFilterKind, string> = {
  [EScenarioMediaFilterKind.SIZE_MORE_THAN]: 'scFilterMediaSizeMore',
  [EScenarioMediaFilterKind.SIZE_LESS_THAN]: 'scFilterMediaSizeLess',
  [EScenarioMediaFilterKind.SIZE_EXACT]: 'scFilterMediaSizeExact',
};

const ARRAY_ANY_KIND_LABEL: Record<EScenarioArrayAnyFilterKind, string> = {
  [EScenarioArrayAnyFilterKind.LENGTH_EXACT]: 'scFilterArrLenExact',
  [EScenarioArrayAnyFilterKind.LENGTH_MORE_THAN]: 'scFilterArrLenMore',
  [EScenarioArrayAnyFilterKind.LENGTH_LESS_THAN]: 'scFilterArrLenLess',
  [EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE]: 'scFilterArrAnyIndexType',
};

export function isListFilterDataType(
  type: EDataTypes,
): type is TScenarioListFilterDataType {
  switch (type) {
    case EDataTypes.NUMBER:
    case EDataTypes.STRING:
    case EDataTypes.ARRAY_NUMBERS:
    case EDataTypes.ARRAY_STRINGS:
    case EDataTypes.BYTES:
    case EDataTypes.BOOLEAN:
    case EDataTypes.IMAGE:
    case EDataTypes.VIDEO:
    case EDataTypes.AUDIO:
    case EDataTypes.PDF:
    case EDataTypes.ANY_FILE:
      return true;
    default:
      return false;
  }
}

export function isMediaDataType(type: EDataTypes): boolean {
  switch (type) {
    case EDataTypes.IMAGE:
    case EDataTypes.VIDEO:
    case EDataTypes.AUDIO:
    case EDataTypes.PDF:
    case EDataTypes.ANY_FILE:
      return true;
    default:
      return false;
  }
}

export function filterKindsForDataType(dataType: EDataTypes): number[] {
  switch (dataType) {
    case EDataTypes.NUMBER:
      return NUMBER_FILTER_KINDS;
    case EDataTypes.STRING:
      return STRING_FILTER_KINDS;
    case EDataTypes.ARRAY_NUMBERS:
      return ARRAY_NUMBERS_FILTER_KINDS;
    case EDataTypes.ARRAY_STRINGS:
      return ARRAY_STRINGS_FILTER_KINDS;
    case EDataTypes.BYTES:
      return BYTES_FILTER_KINDS;
    case EDataTypes.BOOLEAN:
      return BOOLEAN_FILTER_KINDS;
    case EDataTypes.ARRAY_ANY:
      return ARRAY_ANY_FILTER_KINDS;
    case EDataTypes.IMAGE:
    case EDataTypes.VIDEO:
    case EDataTypes.AUDIO:
    case EDataTypes.PDF:
    case EDataTypes.ANY_FILE:
      return MEDIA_FILTER_KINDS;
    default:
      return [];
  }
}

export function filterKindLabelKey(dataType: EDataTypes, kind: number): string {
  switch (dataType) {
    case EDataTypes.NUMBER:
      return NUMBER_KIND_LABEL[kind as EScenarioNumberFilterKind] ?? String(kind);
    case EDataTypes.STRING:
      return STRING_KIND_LABEL[kind as EScenarioStringFilterKind] ?? String(kind);
    case EDataTypes.ARRAY_NUMBERS:
      return ARR_NUM_KIND_LABEL[kind as EScenarioArrayNumbersFilterKind] ?? String(kind);
    case EDataTypes.ARRAY_STRINGS:
      return ARR_STR_KIND_LABEL[kind as EScenarioArrayStringsFilterKind] ?? String(kind);
    case EDataTypes.BYTES:
      return BYTES_KIND_LABEL[kind as EScenarioBytesFilterKind] ?? String(kind);
    case EDataTypes.BOOLEAN:
      return BOOLEAN_KIND_LABEL[kind as EScenarioBooleanFilterKind] ?? String(kind);
    case EDataTypes.ARRAY_ANY:
      return ARRAY_ANY_KIND_LABEL[kind as EScenarioArrayAnyFilterKind] ?? String(kind);
    case EDataTypes.IMAGE:
    case EDataTypes.VIDEO:
    case EDataTypes.AUDIO:
    case EDataTypes.PDF:
    case EDataTypes.ANY_FILE:
      return MEDIA_KIND_LABEL[kind as EScenarioMediaFilterKind] ?? String(kind);
    default:
      return String(kind);
  }
}

export function filterNeedsNumber(dataType: EDataTypes, kind: number): boolean {
  switch (dataType) {
    case EDataTypes.NUMBER:
      return ![
        EScenarioNumberFilterKind.EVEN,
        EScenarioNumberFilterKind.ODD,
        EScenarioNumberFilterKind.INTEGER,
        EScenarioNumberFilterKind.NOT_INTEGER,
      ].includes(kind);
    case EDataTypes.STRING:
      return [
        EScenarioStringFilterKind.LENGTH_MORE_THAN,
        EScenarioStringFilterKind.LENGTH_LESS_THAN,
        EScenarioStringFilterKind.LENGTH_EXACT,
      ].includes(kind);
    case EDataTypes.ARRAY_NUMBERS:
      return ![
        EScenarioArrayNumbersFilterKind.EQUAL,
        EScenarioArrayNumbersFilterKind.NOT_EQUAL,
      ].includes(kind);
    case EDataTypes.ARRAY_STRINGS:
      return [
        EScenarioArrayStringsFilterKind.LENGTH_MORE_THAN,
        EScenarioArrayStringsFilterKind.LENGTH_LESS_THAN,
        EScenarioArrayStringsFilterKind.LENGTH_EXACT,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_MORE_THAN,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_LESS_THAN,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_EXACT,
      ].includes(kind);
    case EDataTypes.BYTES:
      return [
        EScenarioBytesFilterKind.SIZE_EQUAL,
        EScenarioBytesFilterKind.SIZE_MORE_THAN,
        EScenarioBytesFilterKind.SIZE_LESS_THAN,
        EScenarioBytesFilterKind.AS_STRING_LENGTH_EXACT,
        EScenarioBytesFilterKind.AS_STRING_LENGTH_MORE_THAN,
        EScenarioBytesFilterKind.AS_STRING_LENGTH_LESS_THAN,
      ].includes(kind);
    case EDataTypes.ARRAY_ANY:
      return kind !== EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE;
    case EDataTypes.IMAGE:
    case EDataTypes.VIDEO:
    case EDataTypes.AUDIO:
    case EDataTypes.PDF:
    case EDataTypes.ANY_FILE:
      return true;
    default:
      return false;
  }
}

export function filterNeedsString(dataType: EDataTypes, kind: number): boolean {
  switch (dataType) {
    case EDataTypes.STRING:
      return [
        EScenarioStringFilterKind.EQUAL,
        EScenarioStringFilterKind.NOT_EQUAL,
        EScenarioStringFilterKind.REGEX,
      ].includes(kind);
    case EDataTypes.ARRAY_STRINGS:
      return [
        EScenarioArrayStringsFilterKind.CONTAINS,
        EScenarioArrayStringsFilterKind.INDEX_EQUAL,
        EScenarioArrayStringsFilterKind.INDEX_REGEX,
      ].includes(kind);
    case EDataTypes.BYTES:
      return [
        EScenarioBytesFilterKind.EQUAL,
        EScenarioBytesFilterKind.NOT_EQUAL,
        EScenarioBytesFilterKind.AS_STRING_REGEX,
      ].includes(kind);
    default:
      return false;
  }
}

export function filterNeedsIndex(dataType: EDataTypes, kind: number): boolean {
  switch (dataType) {
    case EDataTypes.ARRAY_NUMBERS:
      return [
        EScenarioArrayNumbersFilterKind.INDEX_MORE_THAN,
        EScenarioArrayNumbersFilterKind.INDEX_LESS_THAN,
      ].includes(kind);
    case EDataTypes.ARRAY_STRINGS:
      return [
        EScenarioArrayStringsFilterKind.INDEX_EQUAL,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_MORE_THAN,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_LESS_THAN,
        EScenarioArrayStringsFilterKind.INDEX_LENGTH_EXACT,
        EScenarioArrayStringsFilterKind.INDEX_REGEX,
      ].includes(kind);
    case EDataTypes.ARRAY_ANY:
      return kind === EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE;
    default:
      return false;
  }
}

export function filterNeedsArrayNumbers(dataType: EDataTypes, kind: number): boolean {
  return (
    dataType === EDataTypes.ARRAY_NUMBERS &&
    [
      EScenarioArrayNumbersFilterKind.EQUAL,
      EScenarioArrayNumbersFilterKind.NOT_EQUAL,
    ].includes(kind)
  );
}

export function filterNeedsArrayStrings(dataType: EDataTypes, kind: number): boolean {
  return (
    dataType === EDataTypes.ARRAY_STRINGS &&
    [
      EScenarioArrayStringsFilterKind.EQUAL,
      EScenarioArrayStringsFilterKind.NOT_EQUAL,
    ].includes(kind)
  );
}

export function filterNeedsElementType(dataType: EDataTypes, kind: number): boolean {
  return (
    dataType === EDataTypes.ARRAY_ANY &&
    kind === EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE
  );
}

export function stringValueLabelKey(dataType: EDataTypes, kind: number): string {
  if (dataType === EDataTypes.BYTES) {
    if (
      kind === EScenarioBytesFilterKind.EQUAL ||
      kind === EScenarioBytesFilterKind.NOT_EQUAL
    ) {
      return 'scFilterBase64';
    }
    return 'scFilterRegex';
  }
  if (dataType === EDataTypes.STRING && kind === EScenarioStringFilterKind.REGEX) {
    return 'scFilterRegex';
  }
  if (
    dataType === EDataTypes.ARRAY_STRINGS &&
    kind === EScenarioArrayStringsFilterKind.INDEX_REGEX
  ) {
    return 'scFilterRegex';
  }
  return 'interactionPayloadValue';
}

export function numberValueLabelKey(dataType: EDataTypes, kind: number): string {
  if (dataType === EDataTypes.NUMBER && kind === EScenarioNumberFilterKind.DIVISIBLE_BY) {
    return 'scFilterDivisor';
  }
  if (
    dataType === EDataTypes.STRING ||
    dataType === EDataTypes.ARRAY_NUMBERS ||
    dataType === EDataTypes.ARRAY_STRINGS ||
    dataType === EDataTypes.ARRAY_ANY
  ) {
    if (
      [
        EScenarioStringFilterKind.LENGTH_MORE_THAN,
        EScenarioStringFilterKind.LENGTH_LESS_THAN,
        EScenarioStringFilterKind.LENGTH_EXACT,
        EScenarioArrayNumbersFilterKind.LENGTH_MORE_THAN,
        EScenarioArrayNumbersFilterKind.LENGTH_LESS_THAN,
        EScenarioArrayNumbersFilterKind.LENGTH_EXACT,
        EScenarioArrayStringsFilterKind.LENGTH_MORE_THAN,
        EScenarioArrayStringsFilterKind.LENGTH_LESS_THAN,
        EScenarioArrayStringsFilterKind.LENGTH_EXACT,
        EScenarioArrayAnyFilterKind.LENGTH_EXACT,
        EScenarioArrayAnyFilterKind.LENGTH_MORE_THAN,
        EScenarioArrayAnyFilterKind.LENGTH_LESS_THAN,
      ].includes(kind)
    ) {
      return 'scFilterLength';
    }
  }
  if (dataType === EDataTypes.BYTES || isMediaDataType(dataType)) {
    return 'scFilterSizeBytes';
  }
  return 'interactionPayloadValue';
}

export function defaultKindForDataType(dataType: EDataTypes): number {
  return filterKindsForDataType(dataType)[0] ?? 0;
}

export function createScalarFilterGroup(
  fb: FormBuilder,
  dataType: EDataTypes,
  seed?: {
    kind?: number;
    numberValue?: number | null;
    stringValue?: string | null;
    index?: number | null;
    arrayNumbers?: number[] | null;
    arrayStrings?: string[] | null;
  },
): FormGroup {
  return fb.nonNullable.group({
    kind: [seed?.kind ?? defaultKindForDataType(dataType)],
    numberValue: [seed?.numberValue ?? null as number | null],
    stringValue: [seed?.stringValue ?? ''],
    index: [seed?.index ?? null as number | null],
    arrayNumbers: fb.nonNullable.array(
      (seed?.arrayNumbers ?? []).map((v) => fb.nonNullable.control(v)),
    ),
    arrayStrings: fb.nonNullable.array(
      (seed?.arrayStrings ?? []).map((v) => fb.nonNullable.control(v)),
    ),
  });
}

export function createArrayAnyFilterGroup(
  fb: FormBuilder,
  seed?: IScenarioArrayAnyFilter | null,
): FormGroup {
  const kind = seed?.kind ?? EScenarioArrayAnyFilterKind.LENGTH_EXACT;
  const elementType = seed?.elementType ?? EDataTypes.NUMBER;
  const group = fb.nonNullable.group({
    kind: [kind],
    numberValue: [seed?.numberValue ?? null as number | null],
    index: [seed?.index ?? null as number | null],
    elementType: [elementType as TScenarioArrayAnyIndexElementType],
    nestedFilters: fb.nonNullable.array<FormGroup>([]),
    nestedArrayAny: fb.nonNullable.array<FormGroup>([]),
    nestedJsonFields: fb.nonNullable.array<FormGroup>([]),
  });
  hydrateNestedForArrayAny(fb, group, seed);
  return group;
}

function hydrateNestedForArrayAny(
  fb: FormBuilder,
  group: FormGroup,
  seed?: IScenarioArrayAnyFilter | null,
): void {
  const nestedFilters = group.get('nestedFilters') as FormArray<FormGroup>;
  const nestedArrayAny = group.get('nestedArrayAny') as FormArray<FormGroup>;
  const nestedJsonFields = group.get('nestedJsonFields') as FormArray<FormGroup>;
  nestedFilters.clear();
  nestedArrayAny.clear();
  nestedJsonFields.clear();
  if (!seed) return;
  for (const f of seed.numberFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.NUMBER, {
        kind: f.kind,
        numberValue: f.value,
      }),
    );
  }
  for (const f of seed.stringFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.STRING, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.stringValue,
      }),
    );
  }
  for (const f of seed.arrayNumbersFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.ARRAY_NUMBERS, {
        kind: f.kind,
        numberValue: f.numberValue,
        index: f.index,
        arrayNumbers: f.arrayValue,
      }),
    );
  }
  for (const f of seed.arrayStringsFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.ARRAY_STRINGS, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.stringValue,
        index: f.index,
        arrayStrings: f.arrayValue,
      }),
    );
  }
  for (const f of seed.booleanFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.BOOLEAN, { kind: f.kind }),
    );
  }
  for (const f of seed.bytesFilters ?? []) {
    nestedFilters.push(
      createScalarFilterGroup(fb, EDataTypes.BYTES, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.base64Value ?? f.stringValue,
      }),
    );
  }
  for (const f of seed.arrayAnyFilters ?? []) {
    nestedArrayAny.push(createArrayAnyFilterGroup(fb, f));
  }
  for (const f of seed.jsonFields ?? []) {
    nestedJsonFields.push(createJsonFieldGroup(fb, f));
  }
}

export function createJsonFieldGroup(
  fb: FormBuilder,
  seed?: IScenarioJsonField | null,
): FormGroup {
  const type = seed?.type ?? EDataTypes.STRING;
  const group = fb.nonNullable.group({
    fieldName: [seed?.fieldName ?? ''],
    isRequired: [seed?.isRequired ?? true],
    type: [type as TScenarioJsonFieldDataType],
    filters: fb.nonNullable.array<FormGroup>([]),
    arrayAnyFilters: fb.nonNullable.array<FormGroup>([]),
    jsonFields: fb.nonNullable.array<FormGroup>([]),
  });
  hydrateJsonFieldFilters(fb, group, seed);
  return group;
}

function hydrateJsonFieldFilters(
  fb: FormBuilder,
  group: FormGroup,
  seed?: IScenarioJsonField | null,
): void {
  const filters = group.get('filters') as FormArray<FormGroup>;
  const arrayAnyFilters = group.get('arrayAnyFilters') as FormArray<FormGroup>;
  const jsonFields = group.get('jsonFields') as FormArray<FormGroup>;
  filters.clear();
  arrayAnyFilters.clear();
  jsonFields.clear();
  if (!seed) return;
  for (const f of seed.numberFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.NUMBER, {
        kind: f.kind,
        numberValue: f.value,
      }),
    );
  }
  for (const f of seed.stringFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.STRING, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.stringValue,
      }),
    );
  }
  for (const f of seed.arrayNumbersFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.ARRAY_NUMBERS, {
        kind: f.kind,
        numberValue: f.numberValue,
        index: f.index,
        arrayNumbers: f.arrayValue,
      }),
    );
  }
  for (const f of seed.booleanFilters ?? []) {
    filters.push(createScalarFilterGroup(fb, EDataTypes.BOOLEAN, { kind: f.kind }));
  }
  for (const f of seed.bytesFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.BYTES, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.base64Value ?? f.stringValue,
      }),
    );
  }
  for (const f of seed.arrayAnyFilters ?? []) {
    arrayAnyFilters.push(createArrayAnyFilterGroup(fb, f));
  }
  for (const f of seed.jsonFields ?? []) {
    jsonFields.push(createJsonFieldGroup(fb, f));
  }
}

export function filtersFormFromTyped(
  fb: FormBuilder,
  typed: IScenarioTypedDataFilters | null | undefined,
): {
  filters: FormGroup[];
  jsonFields: FormGroup[];
  arrayAnyFilters: FormGroup[];
} {
  const filters: FormGroup[] = [];
  const jsonFields: FormGroup[] = [];
  const arrayAnyFilters: FormGroup[] = [];
  if (!typed) {
    return { filters, jsonFields, arrayAnyFilters };
  }
  for (const f of typed.numberFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.NUMBER, {
        kind: f.kind,
        numberValue: f.value,
      }),
    );
  }
  for (const f of typed.stringFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.STRING, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.stringValue,
      }),
    );
  }
  for (const f of typed.arrayNumbersFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.ARRAY_NUMBERS, {
        kind: f.kind,
        numberValue: f.numberValue,
        index: f.index,
        arrayNumbers: f.arrayValue,
      }),
    );
  }
  for (const f of typed.arrayStringsFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.ARRAY_STRINGS, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.stringValue,
        index: f.index,
        arrayStrings: f.arrayValue,
      }),
    );
  }
  for (const f of typed.bytesFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.BYTES, {
        kind: f.kind,
        numberValue: f.numberValue,
        stringValue: f.base64Value ?? f.stringValue,
      }),
    );
  }
  for (const f of typed.booleanFilters ?? []) {
    filters.push(createScalarFilterGroup(fb, EDataTypes.BOOLEAN, { kind: f.kind }));
  }
  for (const f of typed.mediaFilters ?? []) {
    filters.push(
      createScalarFilterGroup(fb, EDataTypes.IMAGE, {
        kind: f.kind,
        numberValue: f.bytes,
      }),
    );
  }
  for (const f of typed.jsonFields ?? []) {
    jsonFields.push(createJsonFieldGroup(fb, f));
  }
  for (const f of typed.arrayAnyFilters ?? []) {
    arrayAnyFilters.push(createArrayAnyFilterGroup(fb, f));
  }
  return { filters, jsonFields, arrayAnyFilters };
}

function readArrayNumbers(raw: Record<string, unknown>): number[] {
  return ((raw['arrayNumbers'] as unknown[]) ?? []).map(Number);
}

function readArrayStrings(raw: Record<string, unknown>): string[] {
  return ((raw['arrayStrings'] as unknown[]) ?? []).map(String);
}

export function buildNumberFilters(
  rows: Record<string, unknown>[],
): IScenarioNumberFilter[] {
  return rows.map((f) => ({
    kind: Number(f['kind']) as EScenarioNumberFilterKind,
    value:
      f['numberValue'] != null && f['numberValue'] !== ''
        ? Number(f['numberValue'])
        : null,
  }));
}

export function buildStringFilters(
  rows: Record<string, unknown>[],
): IScenarioStringFilter[] {
  return rows.map((f) => ({
    kind: Number(f['kind']) as EScenarioStringFilterKind,
    stringValue: String(f['stringValue'] ?? '') || null,
    numberValue:
      f['numberValue'] != null && f['numberValue'] !== ''
        ? Number(f['numberValue'])
        : null,
  }));
}

export function buildArrayNumbersFilters(
  rows: Record<string, unknown>[],
): IScenarioArrayNumbersFilter[] {
  return rows.map((f) => {
    const kind = Number(f['kind']) as EScenarioArrayNumbersFilterKind;
    const needsArr = filterNeedsArrayNumbers(EDataTypes.ARRAY_NUMBERS, kind);
    return {
      kind,
      arrayValue: needsArr ? readArrayNumbers(f) : null,
      numberValue:
        f['numberValue'] != null && f['numberValue'] !== ''
          ? Number(f['numberValue'])
          : null,
      index: f['index'] != null && f['index'] !== '' ? Number(f['index']) : null,
    };
  });
}

export function buildArrayStringsFilters(
  rows: Record<string, unknown>[],
): IScenarioArrayStringsFilter[] {
  return rows.map((f) => {
    const kind = Number(f['kind']) as EScenarioArrayStringsFilterKind;
    const needsArr = filterNeedsArrayStrings(EDataTypes.ARRAY_STRINGS, kind);
    return {
      kind,
      arrayValue: needsArr ? readArrayStrings(f) : null,
      stringValue: String(f['stringValue'] ?? '') || null,
      numberValue:
        f['numberValue'] != null && f['numberValue'] !== ''
          ? Number(f['numberValue'])
          : null,
      index: f['index'] != null && f['index'] !== '' ? Number(f['index']) : null,
    };
  });
}

export function buildBytesFilters(
  rows: Record<string, unknown>[],
): IScenarioBytesFilter[] {
  return rows.map((f) => {
    const kind = Number(f['kind']) as EScenarioBytesFilterKind;
    const str = String(f['stringValue'] ?? '') || null;
    const isBase64 =
      kind === EScenarioBytesFilterKind.EQUAL ||
      kind === EScenarioBytesFilterKind.NOT_EQUAL;
    return {
      kind,
      base64Value: isBase64 ? str : null,
      numberValue:
        f['numberValue'] != null && f['numberValue'] !== ''
          ? Number(f['numberValue'])
          : null,
      stringValue: !isBase64 ? str : null,
    };
  });
}

export function buildBooleanFilters(
  rows: Record<string, unknown>[],
): IScenarioBooleanFilter[] {
  return rows.map((f) => ({
    kind: Number(f['kind']) as EScenarioBooleanFilterKind,
  }));
}

export function buildMediaFilters(
  rows: Record<string, unknown>[],
): IScenarioMediaFilter[] {
  return rows.map((f) => ({
    kind: Number(f['kind']) as EScenarioMediaFilterKind,
    bytes: Number(f['numberValue']) || 0,
  }));
}

export function buildArrayAnyFilters(
  rows: Record<string, unknown>[],
): IScenarioArrayAnyFilter[] {
  return rows.map((f) => {
    const kind = Number(f['kind']) as EScenarioArrayAnyFilterKind;
    const elementType =
      (f['elementType'] as TScenarioArrayAnyIndexElementType) ?? null;
    const nested = (f['nestedFilters'] as Record<string, unknown>[]) ?? [];
    const nestedArrayAny =
      (f['nestedArrayAny'] as Record<string, unknown>[]) ?? [];
    const nestedJson =
      (f['nestedJsonFields'] as Record<string, unknown>[]) ?? [];
    const empty: IScenarioArrayAnyFilter = {
      kind,
      numberValue:
        f['numberValue'] != null && f['numberValue'] !== ''
          ? Number(f['numberValue'])
          : null,
      index: f['index'] != null && f['index'] !== '' ? Number(f['index']) : null,
      elementType:
        kind === EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE ? elementType : null,
      numberFilters: null,
      stringFilters: null,
      arrayNumbersFilters: null,
      arrayStringsFilters: null,
      booleanFilters: null,
      bytesFilters: null,
      arrayAnyFilters: null,
      jsonFields: null,
    };
    if (
      kind !== EScenarioArrayAnyFilterKind.INDEX_ELEMENT_TYPE ||
      elementType == null
    ) {
      return empty;
    }
    switch (elementType) {
      case EDataTypes.NUMBER:
        empty.numberFilters = buildNumberFilters(nested);
        break;
      case EDataTypes.STRING:
        empty.stringFilters = buildStringFilters(nested);
        break;
      case EDataTypes.ARRAY_NUMBERS:
        empty.arrayNumbersFilters = buildArrayNumbersFilters(nested);
        break;
      case EDataTypes.ARRAY_STRINGS:
        empty.arrayStringsFilters = buildArrayStringsFilters(nested);
        break;
      case EDataTypes.BOOLEAN:
        empty.booleanFilters = buildBooleanFilters(nested);
        break;
      case EDataTypes.ARRAY_ANY:
        empty.arrayAnyFilters = buildArrayAnyFilters(nestedArrayAny);
        break;
      case EDataTypes.JSON:
        empty.jsonFields = buildJsonFields(nestedJson);
        break;
    }
    return empty;
  });
}

export function buildJsonFields(
  rows: Record<string, unknown>[],
): IScenarioJsonField[] {
  return rows.map((f) => {
    const type = f['type'] as TScenarioJsonFieldDataType;
    const filters = (f['filters'] as Record<string, unknown>[]) ?? [];
    const arrayAnyFilters =
      (f['arrayAnyFilters'] as Record<string, unknown>[]) ?? [];
    const nestedJson = (f['jsonFields'] as Record<string, unknown>[]) ?? [];
    const field: IScenarioJsonField = {
      fieldName: String(f['fieldName'] ?? ''),
      isRequired: !!f['isRequired'],
      type,
      numberFilters: null,
      stringFilters: null,
      arrayNumbersFilters: null,
      booleanFilters: null,
      bytesFilters: null,
      arrayAnyFilters: null,
      jsonFields: null,
    };
    switch (type) {
      case EDataTypes.NUMBER:
        field.numberFilters = buildNumberFilters(filters);
        break;
      case EDataTypes.STRING:
        field.stringFilters = buildStringFilters(filters);
        break;
      case EDataTypes.ARRAY_NUMBERS:
        field.arrayNumbersFilters = buildArrayNumbersFilters(filters);
        break;
      case EDataTypes.BOOLEAN:
        field.booleanFilters = buildBooleanFilters(filters);
        break;
      case EDataTypes.BYTES:
        field.bytesFilters = buildBytesFilters(filters);
        break;
      case EDataTypes.ARRAY_ANY:
        field.arrayAnyFilters = buildArrayAnyFilters(arrayAnyFilters);
        break;
      case EDataTypes.JSON:
        field.jsonFields = buildJsonFields(nestedJson);
        break;
    }
    return field;
  });
}

export function buildTypedFiltersFromCondition(
  raw: Record<string, unknown>,
): IScenarioTypedDataFilters {
  const dataType = raw['typedDataType'] as EDataTypes;
  const filters = (raw['filters'] as Record<string, unknown>[]) ?? [];
  const jsonFields = (raw['jsonFields'] as Record<string, unknown>[]) ?? [];
  const arrayAnyFilters =
    (raw['arrayAnyFilters'] as Record<string, unknown>[]) ?? [];
  const empty: IScenarioTypedDataFilters = {
    dataType,
    numberFilters: null,
    stringFilters: null,
    arrayNumbersFilters: null,
    arrayStringsFilters: null,
    bytesFilters: null,
    booleanFilters: null,
    mediaFilters: null,
    jsonFields: null,
    arrayAnyFilters: null,
  };
  switch (dataType) {
    case EDataTypes.NUMBER:
      empty.numberFilters = buildNumberFilters(filters);
      break;
    case EDataTypes.STRING:
      empty.stringFilters = buildStringFilters(filters);
      break;
    case EDataTypes.ARRAY_NUMBERS:
      empty.arrayNumbersFilters = buildArrayNumbersFilters(filters);
      break;
    case EDataTypes.ARRAY_STRINGS:
      empty.arrayStringsFilters = buildArrayStringsFilters(filters);
      break;
    case EDataTypes.BYTES:
      empty.bytesFilters = buildBytesFilters(filters);
      break;
    case EDataTypes.BOOLEAN:
      empty.booleanFilters = buildBooleanFilters(filters);
      break;
    case EDataTypes.JSON:
      empty.jsonFields = buildJsonFields(jsonFields);
      break;
    case EDataTypes.ARRAY_ANY:
      empty.arrayAnyFilters = buildArrayAnyFilters(arrayAnyFilters);
      break;
    default:
      if (isMediaDataType(dataType)) {
        empty.mediaFilters = buildMediaFilters(filters);
      }
      break;
  }
  return empty;
}
