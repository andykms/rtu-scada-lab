import { ArrayNumbersClass } from "../../classes/data-types/array-numbers/array-numbers.class";
import { ArrayStringsClass } from "../../classes/data-types/array-strings/array-strings.class";
import { BooleanClass } from "../../classes/data-types/boolean/boolean.class";
import { BytesClass } from "../../classes/data-types/bytes/bytes.class";
import { JsonClass } from "../../classes/data-types/JSON/json.class";
import { NumberClass } from "../../classes/data-types/number/number.class";
import { StringClass } from "../../classes/data-types/string/string.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { IScenarioDataPayload } from "../../types/scanarios/payload/scenario-data-payload.type";

export class ScenarioPayloadFactory {
  create(
    payload: IScenarioDataPayload,
  ): IBaseDataType<EDataTypes, unknown> {
    switch (payload.dataType) {
      case EDataTypes.NUMBER:
        return new NumberClass(payload.numberValue ?? 0);
      case EDataTypes.STRING:
        return new StringClass(payload.stringValue ?? "");
      case EDataTypes.BOOLEAN:
        return new BooleanClass(payload.booleanValue ?? false);
      case EDataTypes.ARRAY_NUMBERS:
        return new ArrayNumbersClass(payload.arrayNumbersValue ?? []);
      case EDataTypes.ARRAY_STRINGS:
        return new ArrayStringsClass(payload.arrayStringsValue ?? []);
      case EDataTypes.BYTES:
        return new BytesClass(Buffer.from(payload.bytesBase64 ?? "", "base64"));
      case EDataTypes.JSON:
        return new JsonClass(this.parseJson(payload.jsonValue));
      default:
        return new BytesClass(Buffer.alloc(0));
    }
  }

  private parseJson(raw: string | null): object {
    try {
      const parsed = JSON.parse(raw ?? "{}");
      return parsed != null && typeof parsed === "object" ? parsed : { value: parsed };
    } catch {
      return { value: raw ?? "" };
    }
  }
}
