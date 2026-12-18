const { requireElectron } = require('../helpers/paths');

const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { BooleanClass } = requireElectron('classes/data-types/boolean/boolean.class');
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { ArrayNumbersClass } = requireElectron('classes/data-types/array-numbers/array-numbers.class');
const { ArrayStringsClass } = requireElectron('classes/data-types/array-strings/array-strings.class');
const { BytesClass } = requireElectron('classes/data-types/bytes/bytes.class');

describe('NumberClass — унификация числовых данных', () => {
  test.each([0, 25, -10, 25.5])(
    'корректное восстановление значения %s',
    (value) => {
      const data = new NumberClass(value);

      expect(data.dataType).toBe(EDataTypes.NUMBER);
      expect(Buffer.isBuffer(data.valueSource)).toBe(true);
      expect(data.getNativeValue()).toBe(value);
    },
  );
});

describe('StringClass — унификация строковых данных', () => {
  test('пустая строка сохраняется', () => {
    const data = new StringClass('');

    expect(data.dataType).toBe(EDataTypes.STRING);
    expect(data.getNativeValue()).toBe('');
    expect(data.valueSource.length).toBe(0);
  });

  test('русскоязычная строка сохраняется', () => {
    const text = 'Температура двигателя';
    const data = new StringClass(text);

    expect(data.getNativeValue()).toBe(text);
    expect(data.valueSource.equals(Buffer.from(text))).toBe(true);
  });
});

describe('BooleanClass — унификация булевых данных', () => {
  test.each([
    [true, true],
    [false, false],
  ])('значение %s восстанавливается как %s', (input, expected) => {
    const data = new BooleanClass(input);

    expect(data.dataType).toBe(EDataTypes.BOOLEAN);
    expect(data.getNativeValue()).toBe(expected);
  });
});

describe('JsonClass — унификация JSON', () => {
  test('вложенный объект сохраняет структуру', () => {
    const payload = {
      temperature: 25.5,
      machine: { positionX: 150 },
    };
    const data = new JsonClass(payload);

    expect(data.dataType).toBe(EDataTypes.JSON);
    expect(data.getNativeValue()).toEqual(payload);
  });
});

describe('ArrayNumbersClass — массив чисел', () => {
  test('элементы массива восстанавливаются', () => {
    const arr = [1, 2.5, -3];
    const data = new ArrayNumbersClass(arr);

    expect(data.dataType).toBe(EDataTypes.ARRAY_NUMBERS);
    expect(data.getNativeValue()).toEqual(arr);
  });

  test('пустой массив', () => {
    const data = new ArrayNumbersClass([]);

    expect(data.getNativeValue()).toEqual([]);
  });
});

describe('ArrayStringsClass — массив строк', () => {
  test('элементы и кириллица сохраняются', () => {
    const arr = ['a', 'Привет'];
    const data = new ArrayStringsClass(arr);

    expect(data.dataType).toBe(EDataTypes.ARRAY_STRINGS);
    expect(data.getNativeValue()).toEqual(arr);
  });
});

describe('BytesClass — бинарные данные', () => {
  test('байты в valueSource совпадают с исходным буфером', () => {
    const buffer = Buffer.from([0, 255, 128]);
    const data = new BytesClass(buffer);

    expect(data.dataType).toBe(EDataTypes.BYTES);
    expect(data.getNativeValue().equals(buffer)).toBe(true);
    expect(data.valueSource.equals(buffer)).toBe(true);
  });
});