import { EDataTypes } from '../../../../../electron/types/data-types/base-data-type.type';
import { EControlActionType } from '../../../../../electron/types/services/control/control-action-type.type';
import { EControlActionWhen } from '../../../../../electron/types/services/control/control-action-when.type';
import type { IControlAction } from '../../../../../electron/types/services/control/control-action.type';
import type { IControlActionRule } from '../../../../../electron/types/services/control/control-action-rule.type';
import type { IControlFilters } from '../../../../../electron/types/services/control/filters/control-filters.type';

export function formatControlDataValue(value: unknown): string {
  if (value == null) {
    return '—';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function dataTypeLabel(
  dataType: EDataTypes | null,
  labels: Record<string, string>,
): string {
  if (dataType == null) {
    return '—';
  }
  const map: Partial<Record<EDataTypes, string>> = {
    [EDataTypes.STRING]: labels['dataTypeString'] ?? 'STRING',
    [EDataTypes.NUMBER]: labels['dataTypeNumber'] ?? 'NUMBER',
    [EDataTypes.JSON]: labels['dataTypeJson'] ?? 'JSON',
    [EDataTypes.BOOLEAN]: labels['dataTypeBoolean'] ?? 'BOOLEAN',
    [EDataTypes.ARRAY_NUMBERS]: labels['dataTypeArrayNumbers'] ?? 'ARRAY_NUMBERS',
    [EDataTypes.ARRAY_STRINGS]: labels['dataTypeArrayStrings'] ?? 'ARRAY_STRINGS',
    [EDataTypes.BYTES]: labels['dataTypeBytes'] ?? 'BYTES',
    [EDataTypes.IMAGE]: labels['dataTypeImage'] ?? 'IMAGE',
    [EDataTypes.VIDEO]: labels['dataTypeVideo'] ?? 'VIDEO',
    [EDataTypes.AUDIO]: labels['dataTypeAudio'] ?? 'AUDIO',
    [EDataTypes.PDF]: labels['dataTypePdf'] ?? 'PDF',
    [EDataTypes.ANY_FILE]: labels['dataTypeAnyFile'] ?? 'ANY_FILE',
  };
  return map[dataType] ?? String(dataType);
}

export function describeFilters(
  filters: IControlFilters | null | undefined,
  labels: Record<string, string>,
): string[] {
  if (!filters) {
    return [];
  }
  const lines: string[] = [];
  const push = (key: string, value: unknown) => {
    if (value == null || value === '') {
      return;
    }
    lines.push(`${key}: ${value}`);
  };

  if (filters.numberConfig) {
    const c = filters.numberConfig;
    push(labels['scFilterNumMoreThan'] ?? '>', c.moreThan);
    push(labels['scFilterNumLessThan'] ?? '<', c.lessThan);
    push(labels['scFilterNumMoreOrEqual'] ?? '≥', c.moreOrEqualThan);
    push(labels['scFilterNumLessOrEqual'] ?? '≤', c.lessOrEqualThan);
    push(labels['scFilterNumEqual'] ?? '=', c.equal);
  }
  if (filters.stringConfig) {
    const c = filters.stringConfig;
    push(labels['scFilterLength'] ?? 'length', c.length);
    push('minLength', c.minLength);
    push('maxLength', c.maxLength);
    push(labels['scFilterRegex'] ?? 'regex', c.regularExpression);
    push('minBytes', c.minBytes);
    push('maxBytes', c.maxBytes);
    push('exactBytes', c.exactBytes);
  }
  if (filters.booleanConfig) {
    push(labels['dataTypeBoolean'] ?? 'boolean', filters.booleanConfig.value);
  }
  if (filters.arrayNumbersConfig) {
    const c = filters.arrayNumbersConfig;
    push('minLength', c.minLength);
    push('maxLength', c.maxLength);
    push('length', c.length);
    push('minElement', c.minElement);
    push('maxElement', c.maxElement);
  }
  if (filters.arrayStringsConfig) {
    const c = filters.arrayStringsConfig;
    push('minLength', c.minLength);
    push('maxLength', c.maxLength);
    push('length', c.length);
  }
  if (filters.bytesConfig) {
    const c = filters.bytesConfig;
    push('minBytes', c.minBytes);
    push('maxBytes', c.maxBytes);
    push('exactBytes', c.exactBytes);
  }
  if (filters.mediaConfig) {
    push('minBytes', filters.mediaConfig.minBytes);
    push('maxBytes', filters.mediaConfig.maxBytes);
  }
  if (filters.jsonConfig) {
    lines.push('JSON filters');
  }
  return lines;
}

export function describeRules(
  rules: IControlActionRule[] | null | undefined,
  labels: Record<string, string>,
): string[] {
  if (!rules?.length) {
    return [];
  }
  return rules.flatMap((rule, index) => {
    const when =
      rule.when === EControlActionWhen.MATCH
        ? labels['controlWhenMatch'] ?? 'match'
        : labels['controlWhenMismatch'] ?? 'mismatch';
    const actions = (rule.actions ?? [])
      .map((action) => describeAction(action, labels))
      .filter(Boolean);
    if (actions.length === 0) {
      return [`#${index + 1}: ${when}`];
    }
    return actions.map((action) => `#${index + 1}: ${when} → ${action}`);
  });
}

function describeAction(
  action: IControlAction,
  labels: Record<string, string>,
): string {
  switch (action.type) {
    case EControlActionType.SEND_TO_BLOCK:
      return `${labels['controlActionSendToBlock'] ?? 'send'} → ID: ${action.sendToBlock?.targetBlockId ?? '—'}`;
    case EControlActionType.STOP_APP:
      return labels['controlActionStopApp'] ?? 'stop app';
    case EControlActionType.EXTREME_MESSAGE:
      return `${labels['controlActionExtreme'] ?? 'emergency'}${action.message ? `: ${action.message}` : ''}`;
    case EControlActionType.WARNING:
      return `${labels['controlActionWarning'] ?? 'warning'}${action.message ? `: ${action.message}` : ''}`;
    case EControlActionType.STOP_BLOCKS:
      return `${labels['controlActionStopBlocks'] ?? 'stop blocks'}: ${(action.stopBlockIds ?? []).join(', ') || '—'}`;
    default:
      return String(action.type);
  }
}
