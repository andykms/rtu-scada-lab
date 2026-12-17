import { EHttpClientEventType, IHttpClientEvent } from "../../../../types/events/frontend/network/http-client-event.type";

export class HttpClientEvent implements IHttpClientEvent {
    constructor(
        public blockName: string,
        public blockId: number,
        public type: EHttpClientEventType,
        public method: string,
        public url: string,
        public headers: Record<string, string>,
        public body: any,
        public timestamp: Date
    ) {}
}
