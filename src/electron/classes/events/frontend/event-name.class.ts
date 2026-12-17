import { IEventName } from "../../../types/events/frontend/event-name.type";

export class EventName<T extends string> implements IEventName<T> {
    constructor(
        readonly name: string,
        readonly type: T
    ) {}
}