import { IArrayStringsDataType } from "../../../types/data-types/array-strings/array-strings.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class ArrayStringsClass implements IArrayStringsDataType {
  readonly dataType = EDataTypes.ARRAY_STRINGS;
  readonly valueSource: Buffer;

  constructor(readonly array: string[]) {
    this.valueSource = Buffer.from(JSON.stringify(array));
  }

  getNativeValue(): string[] {
    return JSON.parse(this.valueSource.toString());
  }
}
