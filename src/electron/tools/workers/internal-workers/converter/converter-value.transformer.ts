import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  EConverterValueNumberType,
  EConverterValueStringType,
  IConverterValueNumberConfig,
  IConverterValueStringConfig,
} from "../../../../types/blocks/internal-blocks/converter/converter.value-config.type";
import { IConverterBlock } from "../../../../types/blocks/internal-blocks/converter/converter.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { ConverterDataTypeFactory } from "./converter-data-type.factory";
import { ConverterNativeReader } from "./converter-native.reader";
import { ConverterPipelineError } from "./converter-pipeline.error";

export class ConverterValueTransformer {
  static convert(
    block: IConverterBlock,
    data: IBaseDataType<EDataTypes, unknown>,
  ): IBaseDataType<EDataTypes, unknown> {
    try {
      if (data.dataType === EDataTypes.STRING) {
        const next = this.applyStringOps(
          ConverterNativeReader.asString(data),
          block.convertValueConfig.stringTypeConfig,
        );
        return ConverterDataTypeFactory.fromNative(EDataTypes.STRING, next);
      }
      if (data.dataType === EDataTypes.NUMBER) {
        const next = this.applyNumberOps(
          ConverterNativeReader.asNumber(data),
          block.convertValueConfig.numberTypeConfig,
        );
        return ConverterDataTypeFactory.fromNative(EDataTypes.NUMBER, next);
      }
      return data;
    } catch (error) {
      throw this.asValueError(error);
    }
  }

  private static applyStringOps(
    value: string,
    steps: IConverterValueStringConfig[],
  ): string {
    let current = value;
    for (const step of steps) {
      current = this.applyStringOp(current, step);
    }
    return current;
  }

  private static applyStringOp(
    value: string,
    step: IConverterValueStringConfig,
  ): string {
    switch (step.convertType) {
      case EConverterValueStringType.CLEAR_LEFT_PADS:
        return value.trimStart();
      case EConverterValueStringType.CLEAR_RIGHT_PADS:
        return value.trimEnd();
      case EConverterValueStringType.CLEAR_PADS:
        return value.trim();
      case EConverterValueStringType.ADD_STRING_LEFT:
        return `${step.addStringLeftConfig?.addedString ?? ""}${value}`;
      case EConverterValueStringType.ADD_STRING_RIGHT:
        return `${value}${step.addStringRightConfig?.addedString ?? ""}`;
      case EConverterValueStringType.CUT_STRING: {
        const start = step.cutStringConfig?.startIndex ?? 0;
        const end = step.cutStringConfig?.endIndex ?? value.length;
        return value.slice(start, end);
      }
      case EConverterValueStringType.TO_LOWER_CASE:
        return value.toLowerCase();
      case EConverterValueStringType.TO_UPPER_CASE:
        return value.toUpperCase();
      default:
        throw new AppError(
          `Неизвестная операция преобразования строки`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static applyNumberOps(
    value: number,
    steps: IConverterValueNumberConfig[],
  ): number {
    let current = value;
    for (const step of steps) {
      current = this.applyNumberOp(current, step);
      this.assertFinite(current, "Результат преобразования значения некорректен");
    }
    return current;
  }

  private static applyNumberOp(
    value: number,
    step: IConverterValueNumberConfig,
  ): number {
    switch (step.convertType) {
      case EConverterValueNumberType.MULTIPLY:
        return value * this.requireArgument(step, "умножения");
      case EConverterValueNumberType.DIVIDE: {
        const divisor = this.requireArgument(step, "деления");
        if (divisor === 0) {
          throw new AppError(
            `Деление на ноль`,
            EAppErrorCodes.AppRuntime,
          );
        }
        return value / divisor;
      }
      case EConverterValueNumberType.PLUS:
        return value + this.requireArgument(step, "сложения");
      case EConverterValueNumberType.MINUS:
        return value - this.requireArgument(step, "вычитания");
      case EConverterValueNumberType.ROOT_DEGREE:
        return this.root(value, this.requireArgument(step, "корня"));
      case EConverterValueNumberType.LOG:
        return this.log(value, step);
      case EConverterValueNumberType.LN:
        return this.naturalLog(value);
      case EConverterValueNumberType.SIN:
        return Math.sin(value);
      case EConverterValueNumberType.COS:
        return Math.cos(value);
      case EConverterValueNumberType.TAN:
        return this.tan(value);
      case EConverterValueNumberType.CAT:
        return this.cot(value);
      case EConverterValueNumberType.FORMULA:
        return this.evaluateFormula(step.argument, value);
      default:
        throw new AppError(
          `Неизвестная операция преобразования числа`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static requireArgument(
    step: IConverterValueNumberConfig,
    operation: string,
  ): number {
    if (step.argument == null || step.argument.trim() === "") {
      throw new AppError(
        `Не задан аргумент операции ${operation}`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const parsed = Number(step.argument);
    if (!Number.isFinite(parsed)) {
      throw new AppError(
        `Аргумент операции ${operation} не является числом`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private static root(value: number, degree: number): number {
    if (degree === 0) {
      throw new AppError(
        `Степень корня не может быть равна нулю`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (value < 0) {
      if (!Number.isInteger(degree) || degree % 2 === 0) {
        throw new AppError(
          `Нельзя извлечь корень чётной или дробной степени из отрицательного числа`,
          EAppErrorCodes.AppRuntime,
        );
      }
      return -Math.pow(-value, 1 / degree);
    }
    return Math.pow(value, 1 / degree);
  }

  private static log(value: number, step: IConverterValueNumberConfig): number {
    const argument = this.requireArgument(step, "логарифма");
    const inputInBase = step.logConfig?.inputInBase === true;
    const base = inputInBase ? value : argument;
    const target = inputInBase ? argument : value;
    if (base <= 0 || base === 1 || target <= 0) {
      throw new AppError(
        `Некорректные аргументы логарифма`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return Math.log(target) / Math.log(base);
  }

  private static naturalLog(value: number): number {
    if (value <= 0) {
      throw new AppError(
        `Натуральный логарифм определён только для положительных чисел`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return Math.log(value);
  }

  private static tan(value: number): number {
    if (Math.abs(Math.cos(value)) < Number.EPSILON) {
      throw new AppError(
        `Тангенс не определён для данного значения`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return Math.tan(value);
  }

  private static cot(value: number): number {
    const tangent = this.tan(value);
    if (tangent === 0) {
      throw new AppError(
        `Котангенс не определён для данного значения`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return 1 / tangent;
  }

  private static evaluateFormula(expression: string | null, x: number): number {
    if (expression == null || expression.trim() === "") {
      throw new AppError(
        `Не задана формула преобразования`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const result = new FormulaEvaluator(expression, x).evaluate();
    this.assertFinite(result, "Результат формулы некорректен");
    return result;
  }

  private static assertFinite(value: number, message: string): void {
    if (!Number.isFinite(value)) {
      throw new AppError(message, EAppErrorCodes.AppRuntime);
    }
  }

  private static asValueError(error: unknown): ConverterPipelineError {
    if (error instanceof ConverterPipelineError) {
      return error;
    }
    const message =
      error instanceof AppError
        ? error.message
        : error instanceof Error
          ? error.message
          : String(error);
    return new ConverterPipelineError("value", message);
  }
}

const enum EFormulaToken {
  NUMBER,
  X,
  PLUS,
  MINUS,
  STAR,
  SLASH,
  POWER,
  LPAREN,
  RPAREN,
  EOF,
}

interface IFormulaToken {
  type: EFormulaToken;
  value?: number;
}

class FormulaEvaluator {
  private readonly tokens: IFormulaToken[];
  private position = 0;

  constructor(
    expression: string,
    private readonly x: number,
  ) {
    this.tokens = this.tokenize(expression);
  }

  evaluate(): number {
    const result = this.parseExpression();
    if (this.peek().type !== EFormulaToken.EOF) {
      throw new AppError(
        `Формула содержит недопустимые символы`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return result;
  }

  private parseExpression(): number {
    let left = this.parseTerm();
    while (
      this.peek().type === EFormulaToken.PLUS ||
      this.peek().type === EFormulaToken.MINUS
    ) {
      const op = this.next().type;
      const right = this.parseTerm();
      left = op === EFormulaToken.PLUS ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parsePower();
    while (
      this.peek().type === EFormulaToken.STAR ||
      this.peek().type === EFormulaToken.SLASH
    ) {
      const op = this.next().type;
      const right = this.parsePower();
      if (op === EFormulaToken.SLASH) {
        if (right === 0) {
          throw new AppError(
            `Деление на ноль в формуле`,
            EAppErrorCodes.AppRuntime,
          );
        }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  private parsePower(): number {
    const left = this.parseUnary();
    if (this.peek().type === EFormulaToken.POWER) {
      this.next();
      return left ** this.parsePower();
    }
    return left;
  }

  private parseUnary(): number {
    if (this.peek().type === EFormulaToken.MINUS) {
      this.next();
      return -this.parseUnary();
    }
    if (this.peek().type === EFormulaToken.PLUS) {
      this.next();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const token = this.next();
    if (token.type === EFormulaToken.NUMBER) {
      return token.value ?? 0;
    }
    if (token.type === EFormulaToken.X) {
      return this.x;
    }
    if (token.type === EFormulaToken.LPAREN) {
      const value = this.parseExpression();
      if (this.next().type !== EFormulaToken.RPAREN) {
        throw new AppError(
          `В формуле не закрыта скобка`,
          EAppErrorCodes.AppRuntime,
        );
      }
      return value;
    }
    throw new AppError(
      `Формула содержит недопустимое выражение`,
      EAppErrorCodes.AppRuntime,
    );
  }

  private peek(): IFormulaToken {
    return this.tokens[this.position];
  }

  private next(): IFormulaToken {
    return this.tokens[this.position++];
  }

  private tokenize(expression: string): IFormulaToken[] {
    const tokens: IFormulaToken[] = [];
    let index = 0;
    while (index < expression.length) {
      const char = expression[index];
      if (/\s/.test(char)) {
        index += 1;
        continue;
      }
      if (char === "x" || char === "X") {
        tokens.push({ type: EFormulaToken.X });
        index += 1;
        continue;
      }
      if (char === "+" ) {
        tokens.push({ type: EFormulaToken.PLUS });
        index += 1;
        continue;
      }
      if (char === "-") {
        tokens.push({ type: EFormulaToken.MINUS });
        index += 1;
        continue;
      }
      if (char === "*" && expression[index + 1] === "*") {
        tokens.push({ type: EFormulaToken.POWER });
        index += 2;
        continue;
      }
      if (char === "*") {
        tokens.push({ type: EFormulaToken.STAR });
        index += 1;
        continue;
      }
      if (char === "/") {
        tokens.push({ type: EFormulaToken.SLASH });
        index += 1;
        continue;
      }
      if (char === "(") {
        tokens.push({ type: EFormulaToken.LPAREN });
        index += 1;
        continue;
      }
      if (char === ")") {
        tokens.push({ type: EFormulaToken.RPAREN });
        index += 1;
        continue;
      }
      if (/\d/.test(char) || char === ".") {
        const match = expression.slice(index).match(/^\d*(?:\.\d+)?(?:[eE][+-]?\d+)?/);
        if (!match || match[0] === "" || match[0] === ".") {
          throw new AppError(
            `Формула содержит недопустимое число`,
            EAppErrorCodes.AppRuntime,
          );
        }
        tokens.push({ type: EFormulaToken.NUMBER, value: Number(match[0]) });
        index += match[0].length;
        continue;
      }
      throw new AppError(
        `Формула содержит недопустимый символ "${char}"`,
        EAppErrorCodes.AppRuntime,
      );
    }
    tokens.push({ type: EFormulaToken.EOF });
    return tokens;
  }
}
