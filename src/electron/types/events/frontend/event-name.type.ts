export interface IEventName<T extends string> {
    name: string;
    type: T;
}