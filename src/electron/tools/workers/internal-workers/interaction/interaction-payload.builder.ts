import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ArrayNumbersClass } from "../../../../classes/data-types/array-numbers/array-numbers.class";
import { BooleanClass } from "../../../../classes/data-types/boolean/boolean.class";
import { JsonClass } from "../../../../classes/data-types/JSON/json.class";
import { NumberClass } from "../../../../classes/data-types/number/number.class";
import { StringClass } from "../../../../classes/data-types/string/string.class";
import { IInteractionBlock } from "../../../../types/blocks/internal-blocks/interaction/interaction.type";
import { EInteractionTypes } from "../../../../types/blocks/internal-blocks/interaction/interaction-types.type";
import { IInteractionStringValidation } from "../../../../types/blocks/internal-blocks/interaction/data-types/interaction.string-validation.type";
import { IInteractionNumberValidation } from "../../../../types/blocks/internal-blocks/interaction/data-types/interaction.number-validation.type";
import {
  EDataTypes,
  IBaseDataType,
} from "../../../../types/data-types/base-data-type.type";
import { EInteractionEventType } from "../../../../types/events/frontend/internal/interaction-event.type";

export class InteractionPayloadBuilder {
  static buildFromUserEvent(
    block: IInteractionBlock,
    eventType: EInteractionEventType,
    value: string,
  ): IBaseDataType<EDataTypes, unknown> {
    this.assertUserEventMatchesWidget(block, eventType);

    switch (block.interactionType) {
      case EInteractionTypes.BUTTON:
        return this.buildButtonPayload(block);
      case EInteractionTypes.INPUT_TEXT:
        return this.buildStringInput(block, value);
      case EInteractionTypes.INPUT_NUMBER:
        return this.buildNumberInput(block, value);
      case EInteractionTypes.TOGGLE_BUTTON:
        return this.buildToggle(value);
      case EInteractionTypes.GROUP_SWITCH:
        return this.buildGroupSwitch(block, value);
      case EInteractionTypes.COORDINATE_PLANE:
        return this.buildCoordinate(block, value);
      case EInteractionTypes.SLIDER:
        return this.buildSlider(block, value);
      default:
        throw new AppError(
          `Блок взаимодействия с id ${block.blockId} не имеет типа ввода`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  static formatFeedbackValue(
    block: IInteractionBlock,
    data: IBaseDataType<EDataTypes, unknown>,
  ): string | null {
    switch (block.interactionType) {
      case EInteractionTypes.TOGGLE_BUTTON:
        return String(this.readBoolean(data));
      case EInteractionTypes.GROUP_SWITCH: {
        const text = this.readString(data);
        const positions = block.groupSwitchConfig?.positions ?? [];
        return positions.includes(text) ? text : null;
      }
      case EInteractionTypes.COORDINATE_PLANE: {
        const [x, y] = this.readCoordinatePair(data);
        this.assertCoordinateInDomain(block, x, y);
        return `${x};${y}`;
      }
      case EInteractionTypes.SLIDER: {
        const number = this.readNumber(data);
        this.assertSliderInRange(block, number);
        return String(number);
      }
      default:
        return null;
    }
  }

  private static assertUserEventMatchesWidget(
    block: IInteractionBlock,
    eventType: EInteractionEventType,
  ): void {
    const expected = this.expectedUserEventType(block);
    if (expected == null || expected !== eventType) {
      throw new AppError(
        `Событие ${eventType} не соответствует типу ввода блока взаимодействия с id ${block.blockId}`,
        EAppErrorCodes.AppRuntime,
      );
    }
  }

  private static expectedUserEventType(
    block: IInteractionBlock,
  ): EInteractionEventType | null {
    switch (block.interactionType) {
      case EInteractionTypes.BUTTON:
        return EInteractionEventType.CLICK;
      case EInteractionTypes.INPUT_TEXT:
        return EInteractionEventType.INPUT_STRING;
      case EInteractionTypes.INPUT_NUMBER:
        return EInteractionEventType.INPUT_NUMBER;
      case EInteractionTypes.TOGGLE_BUTTON:
      case EInteractionTypes.GROUP_SWITCH:
        return EInteractionEventType.TOGGLE;
      case EInteractionTypes.COORDINATE_PLANE:
      case EInteractionTypes.SLIDER:
        return EInteractionEventType.POSITION_CHANGED;
      default:
        return null;
    }
  }

  private static buildButtonPayload(
    block: IInteractionBlock,
  ): IBaseDataType<EDataTypes, unknown> {
    const config = block.buttonConfig;
    if (!config) {
      throw new AppError(
        `Не задана конфигурация кнопки блока взаимодействия с id ${block.blockId}`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    switch (config.payloadType) {
      case EDataTypes.NUMBER: {
        if (config.numberValue == null || !Number.isFinite(config.numberValue)) {
          throw new AppError(
            `Кнопка блока ${block.blockId} содержит некорректное числовое значение`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return new NumberClass(config.numberValue);
      }
      case EDataTypes.STRING:
        return new StringClass(config.stringValue ?? "");
      case EDataTypes.JSON:
        return new JsonClass(this.parseJsonObject(config.jsonValue, block.blockId));
      case EDataTypes.BOOLEAN:
        if (config.booleanValue == null) {
          throw new AppError(
            `Кнопка блока ${block.blockId} не содержит булевого значения`,
            EAppErrorCodes.NotFullConfigurations,
          );
        }
        return new BooleanClass(config.booleanValue);
      default:
        throw new AppError(
          `Неподдерживаемый тип данных кнопки блока ${block.blockId}`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
    }
  }

  private static buildStringInput(
    block: IInteractionBlock,
    value: string,
  ): StringClass {
    this.assertStringValidation(value, block.inputTextConfig?.validation ?? null);
    return new StringClass(value);
  }

  private static buildNumberInput(
    block: IInteractionBlock,
    value: string,
  ): NumberClass {
    const number = this.parseFiniteNumber(value, "поля ввода числа");
    this.assertNumberValidation(
      number,
      block.inputNumberConfig?.validation ?? null,
    );
    return new NumberClass(number);
  }

  private static buildToggle(value: string): BooleanClass {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") {
      return new BooleanClass(true);
    }
    if (normalized === "false" || normalized === "0") {
      return new BooleanClass(false);
    }
    throw new AppError(
      `Значение переключателя должно быть true или false`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static buildGroupSwitch(
    block: IInteractionBlock,
    value: string,
  ): StringClass {
    const positions = block.groupSwitchConfig?.positions ?? [];
    if (!positions.includes(value)) {
      throw new AppError(
        `Позиция "${value}" отсутствует в групповом переключателе блока ${block.blockId}`,
        EAppErrorCodes.AppRuntime,
      );
    }
    return new StringClass(value);
  }

  private static buildCoordinate(
    block: IInteractionBlock,
    value: string,
  ): ArrayNumbersClass {
    const [x, y] = this.parseCoordinatePair(value);
    this.assertCoordinateInDomain(block, x, y);
    return new ArrayNumbersClass([x, y]);
  }

  private static buildSlider(
    block: IInteractionBlock,
    value: string,
  ): NumberClass {
    const number = this.parseFiniteNumber(value, "ползунка");
    this.assertSliderInRange(block, number);
    return new NumberClass(number);
  }

  private static assertStringValidation(
    value: string,
    validation: IInteractionStringValidation | null,
  ): void {
    if (!validation) {
      return;
    }
    if (validation.minLength != null && value.length < validation.minLength) {
      throw new AppError(
        `Длина строки меньше минимальной (${validation.minLength})`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (validation.maxLength != null && value.length > validation.maxLength) {
      throw new AppError(
        `Длина строки больше максимальной (${validation.maxLength})`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (validation.length != null && value.length !== validation.length) {
      throw new AppError(
        `Длина строки должна быть равна ${validation.length}`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (validation.regularExpression) {
      try {
        if (!new RegExp(validation.regularExpression).test(value)) {
          throw new AppError(
            `Строка не соответствует регулярному выражению`,
            EAppErrorCodes.AppRuntime,
          );
        }
      } catch (error) {
        if (error instanceof AppError) {
          throw error;
        }
        throw new AppError(
          `Некорректное регулярное выражение валидации`,
          EAppErrorCodes.NotFullConfigurations,
        );
      }
    }
  }

  private static assertNumberValidation(
    value: number,
    validation: IInteractionNumberValidation | null,
  ): void {
    if (!validation) {
      return;
    }
    if (validation.min != null && value < validation.min) {
      throw new AppError(
        `Число меньше минимума (${validation.min})`,
        EAppErrorCodes.AppRuntime,
      );
    }
    if (validation.max != null && value > validation.max) {
      throw new AppError(
        `Число больше максимума (${validation.max})`,
        EAppErrorCodes.AppRuntime,
      );
    }
  }

  private static assertCoordinateInDomain(
    block: IInteractionBlock,
    x: number,
    y: number,
  ): void {
    const config = block.coordinatePlaneConfig;
    if (!config) {
      return;
    }
    if (x < config.xMin || x > config.xMax || y < config.yMin || y > config.yMax) {
      throw new AppError(
        `Координаты выходят за область определения плоскости блока ${block.blockId}`,
        EAppErrorCodes.AppRuntime,
      );
    }
  }

  private static assertSliderInRange(
    block: IInteractionBlock,
    value: number,
  ): void {
    const config = block.sliderConfig;
    if (!config) {
      return;
    }
    if (value < config.min || value > config.max) {
      throw new AppError(
        `Значение ползунка блока ${block.blockId} вне диапазона [${config.min}; ${config.max}]`,
        EAppErrorCodes.AppRuntime,
      );
    }
  }

  private static parseCoordinatePair(value: string): [number, number] {
    const parts = value.split(";");
    if (parts.length < 2) {
      throw new AppError(
        `Координаты должны быть в формате "x;y"`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return [
      this.parseFiniteNumber(parts[0], "координаты X"),
      this.parseFiniteNumber(parts[1], "координаты Y"),
    ];
  }

  private static readCoordinatePair(
    data: IBaseDataType<EDataTypes, unknown>,
  ): [number, number] {
    const native = data.getNativeValue();
    if (!Array.isArray(native) || native.length < 2) {
      throw new AppError(
        `Обратная связь координатной плоскости должна быть массивом чисел [x, y]`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return [
      this.parseFiniteNumber(native[0], "координаты X"),
      this.parseFiniteNumber(native[1], "координаты Y"),
    ];
  }

  private static readBoolean(data: IBaseDataType<EDataTypes, unknown>): boolean {
    const native = data.getNativeValue();
    if (typeof native === "boolean") {
      return native;
    }
    throw new AppError(
      `Обратная связь переключателя должна быть булевым значением`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static readString(data: IBaseDataType<EDataTypes, unknown>): string {
    const native = data.getNativeValue();
    if (typeof native === "string") {
      return native;
    }
    throw new AppError(
      `Обратная связь группового переключателя должна быть строкой`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static readNumber(data: IBaseDataType<EDataTypes, unknown>): number {
    const native = data.getNativeValue();
    if (typeof native === "number" && Number.isFinite(native)) {
      return native;
    }
    throw new AppError(
      `Обратная связь ползунка должна быть числом`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static parseFiniteNumber(value: unknown, label: string): number {
    const parsed = typeof value === "number" ? value : Number(String(value).trim());
    if (!Number.isFinite(parsed) || String(value).trim() === "") {
      throw new AppError(
        `Некорректное значение ${label}`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    return parsed;
  }

  private static parseJsonObject(raw: string | null, blockId: number): Object {
    if (raw == null || raw.trim() === "") {
      throw new AppError(
        `Кнопка блока ${blockId} не содержит JSON`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed === null || typeof parsed !== "object") {
        throw new AppError(
          `JSON кнопки блока ${blockId} должен быть объектом или массивом`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
      }
      return parsed;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        `JSON кнопки блока ${blockId} некорректен`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
  }
}
