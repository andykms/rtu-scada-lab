import { IArrayNumbersDataType } from "../../../types/data-types/array-numbers/array-numbers.type";
import { EDataTypes } from "../../../types/data-types/base-data-type.type";

export class ArrayNumbersClass implements IArrayNumbersDataType {

    readonly dataType = EDataTypes.ARRAY_NUMBERS;
    readonly valueSource: Buffer;

    constructor(readonly array: number[]) {
        this.valueSource = Buffer.from(JSON.stringify(array));
    }

    getNativeValue(): number[] {
        return JSON.parse(this.valueSource.toString());
    }
}