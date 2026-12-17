import { EDataTypes, IBaseDataType } from "../../../types/data-types/base-data-type.type";
import { IControlActionRule } from "../../../types/services/control/control-action-rule.type";
import { IControlEmergency } from "../../../types/services/control/control-emergency.type";
import { IControlFilters } from "../../../types/services/control/filters/control-filters.type";

export class ControlEmergency implements IControlEmergency {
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
