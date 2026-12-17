import { IBooleanDataType } from "../../../types/data-types/boolean/boolean.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class BooleanClass implements IBooleanDataType {
  readonly dataType = EDataTypes.BOOLEAN;
  readonly valueSource: Buffer;

  constructor(readonly value: boolean) {
    this.valueSource = Buffer.from(JSON.stringify(value));
  }

  getNativeValue(): boolean {
    return JSON.parse(this.valueSource.toString());
  }
}
