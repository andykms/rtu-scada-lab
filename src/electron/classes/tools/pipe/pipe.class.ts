export class Pipe<T, K> {
    constructor(readonly func: (bindedFunc: (data: T) => K, arg: T) => void) {}

    intercept(bindedFunc: (data: T)=>K, arg: T) {
        return this.func(bindedFunc, arg);
    }
}
