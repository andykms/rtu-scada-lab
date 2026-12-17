import { IVideoDataType } from "../../../../types/data-types/files/video/video.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class VideoClass implements IVideoDataType {
  readonly dataType = EDataTypes.VIDEO;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue() {
    return this.valueSource
  }
}
