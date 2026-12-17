import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { IScenarioAction } from "../../types/scanarios/actions/scenario-action.type";
import { EScenarioExpectConditionKind } from "../../types/scanarios/expect/scenario-expect-condition-kind.type";
import { IScenarioDataPayload } from "../../types/scanarios/payload/scenario-data-payload.type";
import { EScenarioActionType } from "../../types/scanarios/scenario-action-type.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { ScenarioRunSession } from "./scenario-run.session";

export interface IScenarioActionMeta {
  blockId: number | null;
  expectedValue: string | null;
  expectedDataType: EDataTypes | null;
}

export function describeScenarioAction(
  action: IScenarioAction,
): IScenarioActionMeta {
  switch (action.actionType) {
    case EScenarioActionType.SEND_DATA_TO_BLOCK:
      return payloadMeta(
        action.sendDataToBlock?.blockId ?? null,
        action.sendDataToBlock?.payload ?? null,
      );
    case EScenarioActionType.SIMULATE_DATA_FROM_BLOCK:
      return payloadMeta(
        action.simulateDataFromBlock?.blockId ?? null,
        action.simulateDataFromBlock?.payload ?? null,
      );
    case EScenarioActionType.MOCK_BLOCK:
      return payloadMeta(
        action.mockBlock?.blockId ?? null,
        action.mockBlock?.payload ?? null,
      );
    case EScenarioActionType.WAIT:
      return {
        blockId: null,
        expectedValue: `${action.wait?.delayMs ?? 0} ms`,
        expectedDataType: null,
      };
    case EScenarioActionType.DISABLE_BLOCKS:
      return {
        blockId: null,
        expectedValue: stringifyIds(action.disableBlocks?.blockIds ?? []),
        expectedDataType: null,
      };
    case EScenarioActionType.ENABLE_BLOCKS:
      return {
        blockId: null,
        expectedValue: stringifyIds(action.enableBlocks?.blockIds ?? []),
        expectedDataType: null,
      };
    case EScenarioActionType.EXPECT:
      return describeExpect(action);
    default:
      return { blockId: null, expectedValue: null, expectedDataType: null };
  }
}

export function observeActual(
  action: IScenarioAction,
  session: ScenarioRunSession,
  meta: IScenarioActionMeta,
): { actualValue: string | null; actualDataType: EDataTypes | null } {
  if (action.actionType === EScenarioActionType.WAIT) {
    return { actualValue: meta.expectedValue, actualDataType: null };
  }
  if (
    action.actionType === EScenarioActionType.DISABLE_BLOCKS ||
    action.actionType === EScenarioActionType.ENABLE_BLOCKS ||
    action.actionType === EScenarioActionType.MOCK_BLOCK ||
    action.actionType === EScenarioActionType.SEND_DATA_TO_BLOCK ||
    action.actionType === EScenarioActionType.SIMULATE_DATA_FROM_BLOCK
  ) {
    return { actualValue: meta.expectedValue, actualDataType: meta.expectedDataType };
  }
  if (action.actionType !== EScenarioActionType.EXPECT || meta.blockId == null) {
    return { actualValue: null, actualDataType: null };
  }
  const received = session.receivedOf(meta.blockId);
  const last = received.length > 0 ? received[received.length - 1] : null;
  return describeReceived(last);
}

function payloadMeta(
  blockId: number | null,
  payload: IScenarioDataPayload | null,
): IScenarioActionMeta {
  if (!payload) {
    return { blockId, expectedValue: null, expectedDataType: null };
  }
  return {
    blockId,
    expectedValue: stringifyPayload(payload),
    expectedDataType: payload.dataType,
  };
}

function describeExpect(action: IScenarioAction): IScenarioActionMeta {
  const conditions = action.expect?.conditions ?? [];
  const first = conditions[0];
  if (!first) {
    return { blockId: null, expectedValue: "true", expectedDataType: null };
  }
  if (first.kind === EScenarioExpectConditionKind.ERROR_OCCURRED) {
    return {
      blockId: first.errorOccurred?.blockIds?.[0] ?? null,
      expectedValue: JSON.stringify(first.errorOccurred ?? {}),
      expectedDataType: null,
    };
  }
  const received = first.blockReceived;
  return {
    blockId: received?.blockId ?? null,
    expectedValue: JSON.stringify({
      checkKind: received?.checkKind ?? null,
      order: received?.order ?? null,
      typedFilters: received?.typedFilters ?? null,
      negate: first.negate,
      conditions: conditions.length,
    }),
    expectedDataType: received?.typedFilters?.dataType ?? null,
  };
}

function describeReceived(
  item: IOutputWorkerData<IBaseDataType<EDataTypes, unknown>> | null,
): { actualValue: string | null; actualDataType: EDataTypes | null } {
  if (!item?.data) {
    return { actualValue: null, actualDataType: null };
  }
  let value: unknown;
  try {
    value = item.data.getNativeValue();
  } catch {
    value = undefined;
  }
  return {
    actualValue: stringifyUnknown(value),
    actualDataType: item.data.dataType,
  };
}

function stringifyPayload(payload: IScenarioDataPayload): string {
  switch (payload.dataType) {
    case EDataTypes.NUMBER:
      return String(payload.numberValue ?? 0);
    case EDataTypes.STRING:
      return payload.stringValue ?? "";
    case EDataTypes.BOOLEAN:
      return String(payload.booleanValue ?? false);
    case EDataTypes.ARRAY_NUMBERS:
      return JSON.stringify(payload.arrayNumbersValue ?? []);
    case EDataTypes.ARRAY_STRINGS:
      return JSON.stringify(payload.arrayStringsValue ?? []);
    case EDataTypes.BYTES:
      return payload.bytesBase64 ?? "";
    case EDataTypes.JSON:
      return payload.jsonValue ?? "{}";
    default:
      return "";
  }
}

function stringifyIds(ids: number[]): string {
  return ids.length ? ids.join(", ") : "[]";
}

function stringifyUnknown(value: unknown): string {
  if (value == null) {
    return "null";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Buffer.isBuffer(value)) {
    return value.toString("base64");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
