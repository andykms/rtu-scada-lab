import { IBytesDataType } from "../../../types/data-types/bytes/bytes.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class BytesClass implements IBytesDataType {
  readonly dataType = EDataTypes.BYTES;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue(): Buffer {
    return this.buffer;
  }
}
