const { requireElectron } = require('../helpers/paths');

const { ConverterFilterMatcher } = requireElectron(
  'tools/workers/internal-workers/converter/converter-filter.matcher',
);
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { BooleanClass } = requireElectron('classes/data-types/boolean/boolean.class');
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');

describe('ConverterFilterMatcher — ICoverterFilterConfig', () => {
  const matcher = new ConverterFilterMatcher();

  test('число в диапазоне проходит фильтр', () => {
    const filters = {
      numberTypeConfig: {
        moreOrEqualThan: 15,
        lessOrEqualThan: 35,
        moreThan: null,
        lessThan: null,
        equal: null,
        notEqual: null,
      },
    };

    expect(matcher.match(new NumberClass(25), filters)).toBe(true);
    expect(matcher.match(new NumberClass(14), filters)).toBe(false);
  });

  test('без numberTypeConfig число проходит', () => {
    expect(
      matcher.match(new NumberClass(100), { numberTypeConfig: null }),
    ).toBe(true);
  });

  test('длина строки', () => {
    const filters = {
      stringTypeConfig: {
        minLength: 3,
        maxLength: 5,
        length: null,
        isNumber: null,
        regularExpression: null,
      },
    };

    expect(matcher.match(new StringClass('abcd'), filters)).toBe(true);
    expect(matcher.match(new StringClass('ab'), filters)).toBe(false);
  });

  test('булево значение', () => {
    const filters = {
      booleanTypeConfig: { value: true },
    };

    expect(matcher.match(new BooleanClass(true), filters)).toBe(true);
    expect(matcher.match(new BooleanClass(false), filters)).toBe(false);
  });

  test('JSON с обязательным полем', () => {
    const filters = {
      jsonTypeConfig: {
        fields: [
          {
            fieldName: 'temperature',
            isRequired: true,
            type: EDataTypes.NUMBER,
            numberTypeConfig: null,
          },
        ],
      },
    };

    expect(
      matcher.match(new JsonClass({ temperature: 25, humidity: 60 }), filters),
    ).toBe(true);
    expect(matcher.match(new JsonClass({ humidity: 60 }), filters)).toBe(
      false,
    );
  });
});