export interface IQueueList<T> {
    push: (data: T) => void;
    pop: () => T | null;
}