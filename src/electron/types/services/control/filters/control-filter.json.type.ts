import { EDataTypes } from "../../../data-types/base-data-type.type";
import {
  IControlFilterBooleanConfig,
  IControlFilterNumberConfig,
  IControlFilterStringConfig,
} from "./control-filter.primitive.type";

export type TControlJsonFieldType =
  | EDataTypes.STRING
  | EDataTypes.NUMBER
  | EDataTypes.JSON
  | EDataTypes.ARRAY_ANY
  | EDataTypes.BOOLEAN;

export interface IControlFilterJsonConfig {
  fields: IControlFilterJsonField[];
}

export interface IControlFilterJsonField {
  fieldName: string;
  isRequired: boolean;
  type: TControlJsonFieldType;
  stringTypeConfig?: IControlFilterStringConfig | null;
  numberTypeConfig?: IControlFilterNumberConfig | null;
  jsonTypeConfig?: IControlFilterJsonConfig | null;
  arrayAnyTypeConfig?: IControlFilterJsonArrayConfig | null;
  booleanTypeConfig?: IControlFilterBooleanConfig | null;
}

export interface IControlFilterJsonArrayConfig {
  minLength: number | null;
  maxLength: number | null;
  length: number | null;
  maxBytes: number | null;
  minBytes: number | null;
  exactBytes: number | null;
  type: TControlJsonFieldType;
  stringTypeConfig?: IControlFilterStringConfig | null;
  numberTypeConfig?: IControlFilterNumberConfig | null;
  jsonTypeConfig?: IControlFilterJsonConfig | null;
  arrayAnyTypeConfig?: IControlFilterJsonArrayConfig | null;
  booleanTypeConfig?: IControlFilterBooleanConfig | null;
}
