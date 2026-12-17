export interface IControlFilterNumberConfig {
  moreThan: number | null;
  lessThan: number | null;
  moreOrEqualThan: number | null;
  lessOrEqualThan: number | null;
  equal: number | null;
}

export interface IControlFilterStringConfig {
  minLength: number | null;
  maxLength: number | null;
  length: number | null;
  regularExpression: string | null;
  maxBytes: number | null;
  minBytes: number | null;
  exactBytes: number | null;
}

export interface IControlFilterArrayNumbersConfig {
  maxLength: number | null;
  minLength: number | null;
  length: number | null;
  maxElement: number | null;
  minElement: number | null;
  maxBytes: number | null;
  minBytes: number | null;
  exactBytes: number | null;
}

export interface IControlFilterArrayStringsConfig {
  maxLength: number | null;
  minLength: number | null;
  length: number | null;
  maxElementLength: number | null;
  minElementLength: number | null;
  exactElementLength: number | null;
  maxBytes: number | null;
  minBytes: number | null;
  exactBytes: number | null;
}

export interface IControlFilterBytesConfig {
  maxBytes: number | null;
  minBytes: number | null;
  exactBytes: number | null;
}

export interface IControlFilterMediaConfig {
  maxBytes: number | null;
  minBytes: number | null;
}

export interface IControlFilterBooleanConfig {
  value: boolean | null;
}
