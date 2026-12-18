const { requireElectron } = require('../helpers/paths');

const { ConverterValueTransformer } = requireElectron(
  'tools/workers/internal-workers/converter/converter-value.transformer',
);
const { ConverterPipelineError } = requireElectron(
  'tools/workers/internal-workers/converter/converter-pipeline.error',
);
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const {
  EConverterValueNumberType,
} = requireElectron('types/blocks/internal-blocks/converter/converter.value-config.type');
const {
  EConverterValueStringType,
} = requireElectron('types/blocks/internal-blocks/converter/converter.value-config.type');
const emptyConverterFilter = () => ({
  stringTypeConfig: null,
  numberTypeConfig: null,
  jsonTypeConfig: null,
  booleanTypeConfig: null,
});

function valueBlock(numberSteps, stringSteps = []) {
  return {
    blockId: 1,
    blockName: 'conv',
    inputDataType: EDataTypes.NUMBER,
    convertTypeConfig: {},
    convertValueConfig: {
      numberTypeConfig: numberSteps,
      stringTypeConfig: stringSteps,
    },
    filterConfig: emptyConverterFilter(),
  };
}

const emptyStringStep = {
  addStringLeftConfig: null,
  addStringRightConfig: null,
  cutStringConfig: null,
};

describe('ConverterValueTransformer — числовые операции', () => {
  test.each([
    [EConverterValueNumberType.MULTIPLY, '250', '0.1', 25],
    [EConverterValueNumberType.DIVIDE, '100', '10', 10],
    [EConverterValueNumberType.PLUS, '25', '5', 30],
    [EConverterValueNumberType.MINUS, '25', '5', 20],
  ])('операция %s', (op, start, arg, expected) => {
    const block = valueBlock([
      { convertType: op, argument: arg, logConfig: null },
    ]);
    const result = ConverterValueTransformer.convert(
      block,
      new NumberClass(Number(start)),
    );

    expect(result.getNativeValue()).toBeCloseTo(expected);
  });

  test('последовательность MULTIPLY(2) затем PLUS(5) для входа 10 → 25', () => {
    const block = valueBlock([
      {
        convertType: EConverterValueNumberType.MULTIPLY,
        argument: '2',
        logConfig: null,
      },
      {
        convertType: EConverterValueNumberType.PLUS,
        argument: '5',
        logConfig: null,
      },
    ]);
    const result = ConverterValueTransformer.convert(
      block,
      new NumberClass(10),
    );

    expect(result.getNativeValue()).toBe(25);
  });

  test('формула x * 0.1 + 5 при x=200 → 25', () => {
    const block = valueBlock([
      {
        convertType: EConverterValueNumberType.FORMULA,
        argument: 'x * 0.1 + 5',
        logConfig: null,
      },
    ]);
    const result = ConverterValueTransformer.convert(
      block,
      new NumberClass(200),
    );

    expect(result.getNativeValue()).toBeCloseTo(25);
  });

  test('деление на ноль выбрасывает ConverterPipelineError', () => {
    const block = valueBlock([
      {
        convertType: EConverterValueNumberType.DIVIDE,
        argument: '0',
        logConfig: null,
      },
    ]);

    expect(() =>
      ConverterValueTransformer.convert(block, new NumberClass(1)),
    ).toThrow(ConverterPipelineError);
  });
});

describe('ConverterValueTransformer — строковые операции', () => {
  test('trim и регистр', () => {
    const block = {
      ...valueBlock([]),
      inputDataType: EDataTypes.STRING,
      convertValueConfig: {
        numberTypeConfig: [],
        stringTypeConfig: [
          {
            convertType: EConverterValueStringType.CLEAR_PADS,
            ...emptyStringStep,
          },
          {
            convertType: EConverterValueStringType.TO_UPPER_CASE,
            ...emptyStringStep,
          },
        ],
      },
    };
    const result = ConverterValueTransformer.convert(
      block,
      new StringClass('  ab '),
    );

    expect(result.getNativeValue()).toBe('AB');
  });
});