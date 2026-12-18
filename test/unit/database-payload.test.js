const { requireElectron } = require('../helpers/paths');

const { DatabasePayloadResolver } = requireElectron(
  'tools/workers/network-workers/database/database-payload.resolver',
);
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');

describe('DatabasePayloadResolver — JSON поля прогноза', () => {
  const incoming = {
    initiatorId: 1,
    data: new JsonClass({
      probability_failure: 15.5,
      remaining_working_hours: 120,
    }),
  };

  test('resolveColumns извлекает probability_failure и remaining_working_hours', () => {
    const columns = DatabasePayloadResolver.resolveColumns(
      [
        {
          fieldName: 'probability_failure',
          value: 'JSONprobability_failure',
          isInsertedFromBlock: true,
        },
        {
          fieldName: 'remaining_working_hours',
          value: 'JSONremaining_working_hours',
          isInsertedFromBlock: true,
        },
        {
          fieldName: 'blockName',
          value: 'TestMachine',
          isInsertedFromBlock: false,
        },
      ],
      incoming,
    );

    expect(columns).toEqual([
      { fieldName: 'probability_failure', value: 15.5 },
      { fieldName: 'remaining_working_hours', value: 120 },
      { fieldName: 'blockName', value: 'TestMachine' },
    ]);
  });

  test('вложенный путь machine.positionX', () => {
    const nested = {
      initiatorId: 1,
      data: new JsonClass({ machine: { positionX: 150 } }),
    };
    const columns = DatabasePayloadResolver.resolveColumns(
      [
        {
          fieldName: 'position_x',
          value: 'JSONmachine.positionX',
          isInsertedFromBlock: true,
        },
      ],
      nested,
    );

    expect(columns[0].value).toBe(150);
  });
});