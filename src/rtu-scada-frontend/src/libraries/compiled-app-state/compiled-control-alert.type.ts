import type { EDataTypes } from '../../../../electron/types/data-types/base-data-type.type';
import type { IControlActionRule } from '../../../../electron/types/services/control/control-action-rule.type';
import type { IControlFilters } from '../../../../electron/types/services/control/filters/control-filters.type';

export type TCompiledControlAlertKind = 'warning' | 'emergency';

/** Rich control alert ready for Warning/Crash cards and toast notifications. */
export interface ICompiledControlAlert {
  id: string;
  kind: TCompiledControlAlertKind;
  timestamp: number;
  workerId: number;
  workerName: string;
  message: string;
  dataType: EDataTypes | null;
  dataValue: unknown;
  filters: IControlFilters;
  rules: IControlActionRule[];
}
