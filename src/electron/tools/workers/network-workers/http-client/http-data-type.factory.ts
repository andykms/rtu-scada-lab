import { StringClass } from "../../../../classes/data-types/string/string.class";
import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { BytesClass } from "../../../../classes/data-types/bytes/bytes.class";
import { ImageClass } from "../../../../classes/data-types/files/image/image.class";
import { AudioClass } from "../../../../classes/data-types/files/audio/audio.class";
import { VideoClass } from "../../../../classes/data-types/files/video/video.class";
import { PdfClass } from "../../../../classes/data-types/files/pdf/pdf.class";
import { JsonClass } from "../../../../classes/data-types/JSON/json.class";
import { AnyFileClass } from "../../../../classes/data-types/files/any-file/any-file.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";

export class HttpDataTypeFactory {
  static create(
    dataType: EDataTypes,
    data: Buffer | string,
  ): IBaseDataType<EDataTypes, unknown> {
    const asBuffer = typeof data === "string" ? Buffer.from(data) : data;
    const asText = typeof data === "string" ? data : Buffer.from(data).toString();

    switch (dataType) {
      case EDataTypes.STRING:
        return new StringClass(asText);
      case EDataTypes.NUMBER:
        return new NumberClass(Number(asText));
      case EDataTypes.BYTES:
        return new BytesClass(asBuffer);
      case EDataTypes.IMAGE:
        return new ImageClass(asBuffer);
      case EDataTypes.AUDIO:
        return new AudioClass(asBuffer);
      case EDataTypes.VIDEO:
        return new VideoClass(asBuffer);
      case EDataTypes.PDF:
        return new PdfClass(asBuffer);
      case EDataTypes.ANY_FILE:
        return new AnyFileClass(asBuffer);
      case EDataTypes.JSON:
        return new JsonClass(this.parseJsonObject(asText));
      case EDataTypes.ARRAY_NUMBERS:
        return new ArrayNumbersClass(this.parseNumberArray(asText));
      default:
        throw new AppError(
          `Неподдерживаемый тип HTTP-данных: ${dataType}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  private static parseJsonObject(text: string): Object {
    const parsed: unknown = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object") {
      throw new AppError(
        `HTTP-ответ не является JSON-объектом`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private static parseNumberArray(text: string): number[] {
    const parsed: unknown = JSON.parse(text);
    if (
      !Array.isArray(parsed) ||
      parsed.some((item) => typeof item !== "number")
    ) {
      throw new AppError(
        `HTTP-ответ не является массивом чисел`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }
}
