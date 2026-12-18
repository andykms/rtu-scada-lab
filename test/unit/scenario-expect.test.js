const { requireElectron } = require('../helpers/paths');

const { ScenarioExpectMatcher } = requireElectron('tools/scenarios/scenario-expect.matcher');
const { ScenarioRunSession } = requireElectron('tools/scenarios/scenario-run.session');
const { ScenarioPayloadFactory } = requireElectron('tools/scenarios/scenario-payload.factory');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EScenarioExpectConditionKind } = requireElectron(
  'types/scanarios/expect/scenario-expect-condition-kind.type',
);
const { EScenarioBlockReceivedCheckKind } = requireElectron(
  'types/scanarios/expect/scenario-block-received-check-kind.type',
);
const {
  EScenarioNumberFilterKind,
} = requireElectron('types/scanarios/expect/filters/scenario-number-filter.type');

describe('ScenarioPayloadFactory', () => {
  test('создаёт NumberClass из payload', () => {
    const factory = new ScenarioPayloadFactory();
    const data = factory.create({
      dataType: EDataTypes.NUMBER,
      numberValue: 25.5,
      stringValue: null,
      booleanValue: null,
      arrayNumbersValue: [],
      arrayStringsValue: [],
      bytesBase64: null,
      jsonValue: null,
    });

    expect(data.getNativeValue()).toBe(25.5);
  });
});

describe('ScenarioExpectMatcher — числовое соответствие', () => {
  test('TYPED: значение 25 проходит фильтр EQUAL 25', () => {
    const session = new ScenarioRunSession();
    session.pushReceived({
      blockId: 5,
      blockName: 'ind',
      timestamp: new Date(),
      data: new NumberClass(25),
    });
    const matcher = new ScenarioExpectMatcher();
    const expectAction = {
      conditions: [
        {
          negate: false,
          operatorBefore: null,
          kind: EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA,
          errorOccurred: null,
          blockReceived: {
            blockId: 5,
            checkKind: EScenarioBlockReceivedCheckKind.TYPED,
            order: null,
            typedFilters: {
              dataType: EDataTypes.NUMBER,
              numberFilters: [
                { kind: EScenarioNumberFilterKind.EQUAL, value: 25 },
              ],
              stringFilters: null,
              arrayNumbersFilters: null,
              arrayStringsFilters: null,
              bytesFilters: null,
              booleanFilters: null,
              mediaFilters: null,
              jsonFields: null,
              arrayAnyFilters: null,
            },
          },
        },
      ],
    };

    expect(matcher.match(expectAction, session)).toBe(true);
  });

  test('TYPED: значение 30 не проходит фильтр EQUAL 25', () => {
    const session = new ScenarioRunSession();
    session.pushReceived({
      blockId: 5,
      blockName: 'ind',
      timestamp: new Date(),
      data: new NumberClass(30),
    });
    const matcher = new ScenarioExpectMatcher();
    const expectAction = {
      conditions: [
        {
          negate: false,
          operatorBefore: null,
          kind: EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA,
          errorOccurred: null,
          blockReceived: {
            blockId: 5,
            checkKind: EScenarioBlockReceivedCheckKind.TYPED,
            order: null,
            typedFilters: {
              dataType: EDataTypes.NUMBER,
              numberFilters: [
                { kind: EScenarioNumberFilterKind.EQUAL, value: 25 },
              ],
              stringFilters: null,
              arrayNumbersFilters: null,
              arrayStringsFilters: null,
              bytesFilters: null,
              booleanFilters: null,
              mediaFilters: null,
              jsonFields: null,
              arrayAnyFilters: null,
            },
          },
        },
      ],
    };

    expect(matcher.match(expectAction, session)).toBe(false);
  });
});