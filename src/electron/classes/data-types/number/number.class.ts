import { INumberDataType } from "../../../types/data-types/number/number.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class NumberClass implements INumberDataType {
  readonly dataType = EDataTypes.NUMBER;
  readonly valueSource: Buffer;

  constructor(readonly value: number) {
    this.valueSource = Buffer.from(String(value));
  }

  getNativeValue() {
    return Number(this.valueSource.toString());
  }
}
