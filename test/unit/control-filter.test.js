const { requireElectron } = require('../helpers/paths');

const { ControlFilterMatcher } = requireElectron('tools/control/control-filter.matcher');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { BooleanClass } = requireElectron('classes/data-types/boolean/boolean.class');
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { emptyControlFilters } = require('../helpers/control-filters');

describe('ControlFilterMatcher — контроль числовых параметров', () => {
  let matcher;

  const filters = {
    ...emptyControlFilters(),
    numberConfig: {
      moreThan: null,
      lessThan: null,
      moreOrEqualThan: 15,
      lessOrEqualThan: 35,
      equal: null,
    },
  };

  beforeEach(() => {
    matcher = new ControlFilterMatcher();
  });

  test.each([
    [14.9, false],
    [15, true],
    [15.1, true],
    [25, true],
    [34.9, true],
    [35, true],
    [35.1, false],
    [40, false],
  ])('контроль значения %s: ожидаемое соответствие %s', (value, expected) => {
    const data = new NumberClass(value);

    expect(matcher.match(data, filters)).toBe(expected);
  });

  test('NaN не проходит при настроенном числовом фильтре', () => {
    expect(matcher.match(new NumberClass(NaN), filters)).toBe(false);
  });

  test('без numberConfig числовой фильтр не применяется', () => {
    expect(matcher.match(new NumberClass(100), emptyControlFilters())).toBe(
      true,
    );
  });
});

describe('ControlFilterMatcher — строки, булевы, JSON', () => {
  const matcher = new ControlFilterMatcher();

  test('точная длина строки', () => {
    const filters = {
      ...emptyControlFilters(),
      stringConfig: {
        minLength: null,
        maxLength: null,
        length: 5,
        regularExpression: null,
        minBytes: null,
        maxBytes: null,
        exactBytes: null,
      },
    };

    expect(matcher.match(new StringClass('12345'), filters)).toBe(true);
    expect(matcher.match(new StringClass('1234'), filters)).toBe(false);
  });

  test('булево: true соответствует условию true', () => {
    const filters = {
      ...emptyControlFilters(),
      booleanConfig: { value: true },
    };

    expect(matcher.match(new BooleanClass(true), filters)).toBe(true);
    expect(matcher.match(new BooleanClass(false), filters)).toBe(false);
  });

  test('JSON: обязательные числовые поля temperature и humidity', () => {
    const filters = {
      ...emptyControlFilters(),
      jsonConfig: {
        fields: [
          {
            fieldName: 'temperature',
            isRequired: true,
            type: EDataTypes.NUMBER,
            numberTypeConfig: null,
            stringTypeConfig: null,
            booleanTypeConfig: null,
            jsonTypeConfig: null,
            arrayAnyTypeConfig: null,
          },
          {
            fieldName: 'humidity',
            isRequired: true,
            type: EDataTypes.NUMBER,
            numberTypeConfig: null,
            stringTypeConfig: null,
            booleanTypeConfig: null,
            jsonTypeConfig: null,
            arrayAnyTypeConfig: null,
          },
        ],
      },
    };

    expect(
      matcher.match(new JsonClass({ temperature: 25.5, humidity: 60 }), filters),
    ).toBe(true);
    expect(
      matcher.match(new JsonClass({ temperature: 'error', humidity: 60 }), filters),
    ).toBe(false);
  });
});