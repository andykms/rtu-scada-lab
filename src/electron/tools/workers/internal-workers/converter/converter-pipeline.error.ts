import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";

export type TConverterPipelineStage = "type" | "value";

export class ConverterPipelineError extends AppError {
  constructor(
    readonly stage: TConverterPipelineStage,
    message: string,
  ) {
    super(message, EAppErrorCodes.AppRuntime);
  }
}
