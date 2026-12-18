const { requireElectron } = require('../helpers/paths');

const { ConverterTypeTransformer } = requireElectron(
  'tools/workers/internal-workers/converter/converter-type.transformer',
);
const { ConverterPipelineError } = requireElectron(
  'tools/workers/internal-workers/converter/converter-pipeline.error',
);
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const emptyConverterFilter = () => ({
  stringTypeConfig: null,
  numberTypeConfig: null,
  jsonTypeConfig: null,
  booleanTypeConfig: null,
});

const SAMPLE_JSON = {
  temperature: 25.5,
  humidity: 60,
  machine: { positionX: 150 },
};

function baseBlock(overrides) {
  return {
    blockId: 1,
    blockName: 'converter',
    convertValueConfig: { stringTypeConfig: [], numberTypeConfig: [] },
    filterConfig: emptyConverterFilter(),
    ...overrides,
  };
}

function stringToNumberBlock() {
  return baseBlock({
    inputDataType: EDataTypes.STRING,
    convertTypeConfig: {
      inputTypeString: {
        outputType: EDataTypes.NUMBER,
        arrayStringsConfig: null,
      },
    },
  });
}

function jsonPathBlock(path) {
  return baseBlock({
    inputDataType: EDataTypes.JSON,
    convertTypeConfig: {
      inputTypeJson: {
        outputType: EDataTypes.NUMBER,
        jsonFieldConfig: {
          path,
          outputType: EDataTypes.NUMBER,
        },
      },
    },
  });
}

describe('ConverterTypeTransformer — преобразование типов', () => {
  test.each([
    ['25', 25],
    ['25.5', 25.5],
    ['-10', -10],
  ])('STRING → NUMBER: «%s» → %s', (text, expected) => {
    const block = stringToNumberBlock();
    const result = ConverterTypeTransformer.convert(block, new StringClass(text));

    expect(result.dataType).toBe(EDataTypes.NUMBER);
    expect(result.getNativeValue()).toBe(expected);
  });

  test('NUMBER → STRING', () => {
    const block = baseBlock({
      inputDataType: EDataTypes.NUMBER,
      convertTypeConfig: {
        inputTypeNumber: { outputType: EDataTypes.STRING },
      },
    });
    const result = ConverterTypeTransformer.convert(block, new NumberClass(25));

    expect(result.dataType).toBe(EDataTypes.STRING);
    expect(result.getNativeValue()).toBe('25');
  });

  test('STRING → JSON не поддерживается и выбрасывает ошибку', () => {
    const block = baseBlock({
      inputDataType: EDataTypes.STRING,
      convertTypeConfig: {
        inputTypeString: {
          outputType: EDataTypes.JSON,
          arrayStringsConfig: null,
        },
      },
    });

    expect(() =>
      ConverterTypeTransformer.convert(block, new StringClass('{"a":1}')),
    ).toThrow(ConverterPipelineError);
  });

  test.each([
    ['temperature', 25.5],
    ['humidity', 60],
    ['machine.positionX', 150],
  ])('JSON путь %s → %s', (path, expected) => {
    const block = jsonPathBlock(path);
    const result = ConverterTypeTransformer.convert(
      block,
      new JsonClass(SAMPLE_JSON),
    );

    expect(result.dataType).toBe(EDataTypes.NUMBER);
    expect(result.getNativeValue()).toBe(expected);
  });

  test('«error» → NUMBER выбрасывает ConverterPipelineError', () => {
    const block = stringToNumberBlock();

    expect(() =>
      ConverterTypeTransformer.convert(block, new StringClass('error')),
    ).toThrow(ConverterPipelineError);
  });

  test('отсутствующий JSON-путь выбрасывает ошибку', () => {
    const block = jsonPathBlock('missingField');

    expect(() =>
      ConverterTypeTransformer.convert(block, new JsonClass(SAMPLE_JSON)),
    ).toThrow(ConverterPipelineError);
  });

  test('несовместимый входной тип данных', () => {
    const block = stringToNumberBlock();

    expect(() =>
      ConverterTypeTransformer.convert(block, new NumberClass(5)),
    ).toThrow(ConverterPipelineError);
  });
});