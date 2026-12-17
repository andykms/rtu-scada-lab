import { EDataTypes, IBaseDataType } from "../../../types/data-types/base-data-type.type";
import { IControlActionRule } from "../../../types/services/control/control-action-rule.type";
import { IControlWarning } from "../../../types/services/control/control-warning.type";
import { IControlFilters } from "../../../types/services/control/filters/control-filters.type";

export class ControlWarning implements IControlWarning {
  readonly timestamp: Date;

  constructor(
    readonly data: IBaseDataType<EDataTypes, unknown>,
    readonly filters: IControlFilters,
    readonly rules: IControlActionRule[],
    readonly workerId: number,
    readonly message: string | null,
    timestamp?: Date,
  ) {
    this.timestamp = timestamp ?? new Date();
  }
}
