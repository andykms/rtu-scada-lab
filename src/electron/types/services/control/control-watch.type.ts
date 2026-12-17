import { EDataTypes } from "../../data-types/base-data-type.type";
import { EControlChannel } from "./control-channel.type";
import { IControlActionRule } from "./control-action-rule.type";
import { IControlFilters } from "./filters/control-filters.type";

export interface IControlWatch {
  blockId: number;
  channel: EControlChannel;
  dataType: EDataTypes;
  filters: IControlFilters;
  rules: IControlActionRule[];
}
