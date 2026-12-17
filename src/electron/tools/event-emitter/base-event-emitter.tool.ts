export class BaseEventEmmiterTool<T> {
    events: Record<string, ((data: T) => void)[]> = {};

    createEvent(event: string) {
        this.events[event] = []
    }

    deleteEvent(event: string) {
        delete this.events[event]
    }

    on(event: string, callback: (data: T) => void) {
        if(this.events[event]) {
            this.events[event].push(callback);
        } else {
            this.events[event] = [];
            this.events[event].push(callback);
        }
    }

    emit(event: string, data: T) {
        if (this.events[event]) {
            this.events[event].forEach(callback => callback(data));
        }
    }
}