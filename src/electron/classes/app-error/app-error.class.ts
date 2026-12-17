import { EAppErrorCodes } from "./app-error-codes";

export class AppError {
    constructor(readonly message: string, readonly code: EAppErrorCodes) {}
}