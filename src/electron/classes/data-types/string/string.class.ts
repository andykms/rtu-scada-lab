import { IStringDataType } from "../../../types/data-types/string/string.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class StringClass implements IStringDataType {
  readonly dataType = EDataTypes.STRING;
  readonly valueSource: Buffer = Buffer.alloc(0);

  constructor(readonly stroke: string) {
    this.valueSource = Buffer.from(stroke);
  }

  getNativeValue() {
    return this.valueSource.toString()
  }
}
