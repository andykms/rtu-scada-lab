import { IAnyFileDataType } from "../../../../types/data-types/files/any-file/any-file.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class AnyFileClass implements IAnyFileDataType {
  readonly dataType = EDataTypes.ANY_FILE;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue() {
    return this.valueSource
  }
}
