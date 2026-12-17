import { TMediaBlockRequestData } from "../../../../types/blocks/internal-blocks/media/data-types/media.request-data.type";
import {
    EMediaEventType,
    IMediaEvent,
} from "../../../../types/events/frontend/internal/media-event.type";

export class MediaEvent implements IMediaEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EMediaEventType,
        public mediaType: TMediaBlockRequestData,
        public mimeType: string,
        public fileName: string,
        public dataUrl: string,
        public byteLength: number,
        public timestamp: Date,
    ) {}
}
