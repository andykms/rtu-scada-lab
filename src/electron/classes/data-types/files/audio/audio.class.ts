import { IAudioDataType } from "../../../../types/data-types/files/audio/audio.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export class AudioClass implements IAudioDataType {
  readonly dataType = EDataTypes.AUDIO;
  readonly valueSource: Buffer;

  constructor(readonly buffer: Buffer) {
    this.valueSource = buffer;
  }

  getNativeValue() {
    return this.valueSource
  }
}
