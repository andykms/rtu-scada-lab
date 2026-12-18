const { requireElectron } = require('../helpers/paths');

const { DatabaseQueryBuilder } = requireElectron(
  'tools/workers/network-workers/database/database-query.builder',
);
const { EDatabaseFilterTypes } = requireElectron(
  'types/blocks/network-blocks/database/data-types/database.filter-types',
);
const { EDatabaseOperatorTypes } = requireElectron(
  'types/blocks/network-blocks/database/data-types/database.operator-types',
);

const mysqlDialect = {
  placeholder: () => '?',
  quoteIdent: (id) => `\`${id}\``,
};

describe('DatabaseQueryBuilder — MySQL диалект', () => {
  const table = { database: null, schema: null, table: 'Machine_malfunctions_predict' };

  test('INSERT формирует параметризованный SQL', () => {
    const built = DatabaseQueryBuilder.insert(
      table,
      [
        { fieldName: 'probability_failure', value: 15.5 },
        { fieldName: 'remaining_working_hours', value: 120 },
        { fieldName: 'blockName', value: 'TestMachine' },
      ],
      mysqlDialect,
    );

    expect(built.sql).toBe(
      'INSERT INTO `Machine_malfunctions_predict` (`probability_failure`, `remaining_working_hours`, `blockName`) VALUES (?, ?, ?)',
    );
    expect(built.params).toEqual([15.5, 120, 'TestMachine']);
  });

  test('UPDATE с WHERE и порядком параметров', () => {
    const built = DatabaseQueryBuilder.update(
      table,
      [{ fieldName: 'probability_failure', value: 20 }],
      [
        {
          fieldName: 'blockName',
          filterType: EDatabaseFilterTypes.EQUAL,
          value: 'TestMachine',
          operatorNextFilter: EDatabaseOperatorTypes.AND,
        },
        {
          fieldName: 'remaining_working_hours',
          filterType: EDatabaseFilterTypes.MORE_OR_EQUAL,
          value: 0,
          operatorNextFilter: null,
        },
      ],
      mysqlDialect,
    );

    expect(built.sql).toContain('UPDATE `Machine_malfunctions_predict` SET');
    expect(built.sql).toContain('`probability_failure` = ?');
    expect(built.sql).toContain('`blockName` = ?');
    expect(built.sql).toContain('`remaining_working_hours` >= ?');
    expect(built.params).toEqual([20, 'TestMachine', 0]);
  });

  test('пустой INSERT выбрасывает ошибку', () => {
    expect(() =>
      DatabaseQueryBuilder.insert(table, [], mysqlDialect),
    ).toThrow();
  });
});