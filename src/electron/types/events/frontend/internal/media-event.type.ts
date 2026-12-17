import { TMediaBlockRequestData } from "../../../blocks/internal-blocks/media/data-types/media.request-data.type";
import { IWorkerEventBaseInfo } from "../../../workers/worker-event-base-info.type";
import { IEventName } from "../event-name.type";

export interface IMediaEvent extends IWorkerEventBaseInfo {
    type: EMediaEventType;
    mediaType: TMediaBlockRequestData;
    mimeType: string;
    fileName: string;
    /** Data URL (`data:<mime>;base64,...`) — можно сразу ставить в `src` / `href`. */
    dataUrl: string;
    byteLength: number;
}

export enum EMediaEventType {
    GET_MEDIA = "get_media"
}

export interface IMediaEventName extends IEventName<EMediaEventType> {}
