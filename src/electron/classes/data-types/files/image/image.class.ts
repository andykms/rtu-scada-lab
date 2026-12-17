import { IImageDataType } from "../../../../types/data-types/files/image/image.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class ImageClass implements IImageDataType {
  readonly dataType = EDataTypes.IMAGE;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue() {
    return this.valueSource
  }
}
