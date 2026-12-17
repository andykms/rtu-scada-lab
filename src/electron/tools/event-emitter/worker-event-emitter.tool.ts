import { Pipe } from "../../classes/tools/pipe/pipe.class";
import { EDataTypes, IBaseDataType } from "../../types/data-types/base-data-type.type";
import { IOutputWorkerData } from "../../types/workers/output-data-worker.type";
import { IWorkerError } from "../../types/workers/worker-error.type";

export class EventEmitterTool {
    private readonly workerEvents: Record<string, (<T extends IBaseDataType<any, any>>(data: IOutputWorkerData<T>) => void)[]> = {};
    private readonly workerErrorEvents: Record<string, ((info: IWorkerError) => void)[]> = {};
    private readonly workerEventsPipes: Record<string, Pipe<IOutputWorkerData<any>, void>[]> = {}
    private readonly outputMocks = new Map<number, IBaseDataType<EDataTypes, unknown>>();

    createWorkerEvent(event: string) {
        this.workerEvents[event] = [];
    }

    setOutputMock(blockId: number, data: IBaseDataType<EDataTypes, unknown>) {
        this.outputMocks.set(blockId, data);
    }

    clearOutputMock(blockId: number) {
        this.outputMocks.delete(blockId);
    }

    async emitWorkerEvent<T extends IBaseDataType<any, any>>(event: string, data: IOutputWorkerData<T>) {
        const mock = this.outputMocks.get(data.blockId);
        const outgoing = (mock ? { ...data, data: mock } : data) as IOutputWorkerData<T>;
        if (this.workerEvents[event]) {
            const promises = [];
            for(const callback of this.workerEvents[event]) {
                promises.push(callback(outgoing));
            }
            // Promise.race([]) never settles — skip when nobody subscribed yet.
            if (promises.length > 0) {
                await Promise.race(promises);
            }
        }
    }

    onWorkerEvent(event: string, callback: <T extends IBaseDataType<any, any>>(data: IOutputWorkerData<T>) => void) {
        if(this.workerEvents[event]) {
            this.workerEvents[event].push(callback);
        } else {
            this.workerEvents[event] = [];
            this.workerEvents[event].push(callback);
        }
    }

    deleteWorkerEvent(event: string) {
        delete this.workerEvents[event];
    }

    createWorkerErrorEvent(event: string) {
        this.workerErrorEvents[event] = [];
    }

    async emitWorkerErrorEvent(event: string, info: IWorkerError) {
        if (this.workerErrorEvents[event]) {
            const promises = []
            for(const callback of this.workerErrorEvents[event]) {
                promises.push(callback(info));
            }
            await Promise.race(promises);
        }
    }

    onWorkerErrorEvent(event: string, callback: (info: IWorkerError) => void) {
        if(this.workerErrorEvents[event]) {
            this.workerErrorEvents[event].push(callback);
        } else {
            this.workerErrorEvents[event] = [];
            this.workerErrorEvents[event].push(callback);
        }
    }

    deleteWorkerErrorEvent(event: string) {
        delete this.workerErrorEvents[event];
    }

    bindWorkerEventPipe(eventName: string, pipe: Pipe<IOutputWorkerData<IBaseDataType<EDataTypes, unknown>>, void>) {
        this.workerEventsPipes[eventName].push(pipe);
    }
}