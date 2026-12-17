import { existsSync, readFileSync } from "fs";
import { ArrayNumbersClass } from "../../classes/data-types/array-numbers/array-numbers.class";
import { ArrayStringsClass } from "../../classes/data-types/array-strings/array-strings.class";
import { BooleanClass } from "../../classes/data-types/boolean/boolean.class";
import { BytesClass } from "../../classes/data-types/bytes/bytes.class";
import { AnyFileClass } from "../../classes/data-types/files/any-file/any-file.class";
import { AudioClass } from "../../classes/data-types/files/audio/audio.class";
import { ImageClass } from "../../classes/data-types/files/image/image.class";
import { PdfClass } from "../../classes/data-types/files/pdf/pdf.class";
import { VideoClass } from "../../classes/data-types/files/video/video.class";
import { JsonClass } from "../../classes/data-types/JSON/json.class";
import { NumberClass } from "../../classes/data-types/number/number.class";
import { StringClass } from "../../classes/data-types/string/string.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../types/data-types/base-data-type.type";
import { IControlCustomSendValue } from "../../types/services/control/control-send-to-block.type";

export class ControlPayloadFactory {
  createCustom(
    targetDataType: EDataTypes,
    custom: IControlCustomSendValue | null,
    observed: IBaseDataType<EDataTypes, unknown>,
  ): IBaseDataType<EDataTypes, unknown> {
    const source = custom ?? this.emptyCustom();
    switch (targetDataType) {
      case EDataTypes.NUMBER:
        return new NumberClass(source.numberValue ?? 0);
      case EDataTypes.STRING:
        return new StringClass(source.stringValue ?? "");
      case EDataTypes.BOOLEAN:
        return new BooleanClass(source.booleanValue ?? false);
      case EDataTypes.ARRAY_NUMBERS:
        return new ArrayNumbersClass(source.arrayNumbersValue ?? []);
      case EDataTypes.ARRAY_STRINGS:
        return new ArrayStringsClass(source.arrayStringsValue ?? []);
      case EDataTypes.BYTES:
        return new BytesClass(Buffer.from(source.bytesBase64 ?? "", "base64"));
      case EDataTypes.JSON:
        return new JsonClass(this.parseJson(source.jsonValue, observed));
      case EDataTypes.IMAGE:
        return new ImageClass(this.readFile(source.filePath));
      case EDataTypes.VIDEO:
        return new VideoClass(this.readFile(source.filePath));
      case EDataTypes.AUDIO:
        return new AudioClass(this.readFile(source.filePath));
      case EDataTypes.PDF:
        return new PdfClass(this.readFile(source.filePath));
      case EDataTypes.ANY_FILE:
        return new AnyFileClass(this.readFile(source.filePath));
      default:
        return observed;
    }
  }

  private parseJson(
    raw: string | null,
    observed: IBaseDataType<EDataTypes, unknown>,
  ): object {
    const observedJson = this.safeJson(observed);
    const source = (raw ?? "{}").replace(/\$data/g, observedJson);
    try {
      const parsed = JSON.parse(source);
      return parsed != null && typeof parsed === "object" ? parsed : { value: parsed };
    } catch {
      return { value: source };
    }
  }

  private safeJson(data: IBaseDataType<EDataTypes, unknown>): string {
    try {
      return JSON.stringify(data.getNativeValue());
    } catch {
      return "null";
    }
  }

  private readFile(filePath: string | null): Buffer {
    if (!filePath || !existsSync(filePath)) {
      return Buffer.alloc(0);
    }
    return readFileSync(filePath);
  }

  private emptyCustom(): IControlCustomSendValue {
    return {
      numberValue: null,
      stringValue: null,
      arrayNumbersValue: null,
      arrayStringsValue: null,
      jsonValue: null,
      booleanValue: null,
      bytesBase64: null,
      filePath: null,
    };
  }
}
