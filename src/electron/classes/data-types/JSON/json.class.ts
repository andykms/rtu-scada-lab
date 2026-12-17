import { IJsonDataType } from "../../../types/data-types/JSON/json.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class JsonClass implements IJsonDataType {
  readonly dataType = EDataTypes.JSON;
  readonly valueSource: Buffer;

  constructor(readonly json: Object) {
    this.valueSource = Buffer.from(JSON.stringify(json));
  }

  getNativeValue() {
    return JSON.parse(this.valueSource.toString())
  }
}
