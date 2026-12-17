import { IPdfDataType } from "../../../../types/data-types/files/pdf/pdf.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class PdfClass implements IPdfDataType {
  readonly dataType = EDataTypes.PDF;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue() {
    return this.valueSource
  }
}
