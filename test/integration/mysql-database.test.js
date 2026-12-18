const { requireElectron } = require('../helpers/paths');
const {
  mysqlEnvConfigured,
  mysqlConnectionConfig,
} = require('../helpers/load-mysql-env');
const { waitForCondition } = require('../helpers/wait');

const { MysqlDatabaseClient } = requireElectron(
  'tools/workers/network-workers/database/mysql.database-client',
);
const { DatabaseQueryBuilder } = requireElectron(
  'tools/workers/network-workers/database/database-query.builder',
);
const { DatabaseWorker } = requireElectron(
  'tools/workers/network-workers/database/database.worker',
);
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { FrontendDatabaseEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/network/database-event-emmiter.tool',
);
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EDatabaseVariants } = requireElectron(
  'types/blocks/network-blocks/database/database.variants',
);
const { EDatabaseQueryType } = requireElectron(
  'types/blocks/network-blocks/database/database-query-type',
);
const { ENonRealtimeSettingOption } = requireElectron(
  'types/blocks/network-blocks/non-realtime-network-block.type',
);
const { EDatabaseEventType } = requireElectron(
  'types/events/frontend/network/database-event.type',
);
const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');

const mysqlDialect = {
  placeholder: () => '?',
  quoteIdent: (id) => `\`${id}\``,
};

const PREDICT_TABLE = 'Machine_malfunctions_predict';
const MEASURE_TABLE = 'integration_measurements';

const describeMysql = mysqlEnvConfigured() ? describe : describe.skip;

describeMysql('Интеграция — MySQL (IT-20..IT-24)', () => {
  /** @type {import('../../dist/electron/tools/workers/network-workers/database/mysql.database-client').MysqlDatabaseClient} */
  let client;

  beforeAll(async () => {
    if (!mysqlEnvConfigured()) {
      return;
    }
    client = new MysqlDatabaseClient(mysqlConnectionConfig());
    await client.connect();
    await client.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlConnectionConfig().databaseName}\``);
    await client.query(`USE \`${mysqlConnectionConfig().databaseName}\``);
    await client.query(`
      CREATE TABLE IF NOT EXISTS \`${MEASURE_TABLE}\` (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sample_value DOUBLE NOT NULL,
        blockName VARCHAR(128) NOT NULL
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS \`${PREDICT_TABLE}\` (
        id INT AUTO_INCREMENT PRIMARY KEY,
        probability_failure DOUBLE NOT NULL,
        remaining_working_hours DOUBLE NOT NULL,
        blockName VARCHAR(128) NOT NULL,
        timestamp DATETIME NOT NULL
      )
    `);
  });

  afterAll(async () => {
    if (client) {
      await client.disconnect();
    }
  });

  beforeEach(async () => {
    if (!client?.connected) {
      return;
    }
    await client.query(`DELETE FROM \`${MEASURE_TABLE}\``);
    await client.query(`DELETE FROM \`${PREDICT_TABLE}\``);
  });

  test('IT-20: успешное подключение клиента MySQL', async () => {
    expect(client.connected).toBe(true);
    const ping = await client.query('SELECT 1 AS ok');
    expect(ping.rows[0].ok).toBe(1);
  });

  test('IT-21: INSERT измерения 25.5 и проверка SELECT', async () => {
    const built = DatabaseQueryBuilder.insert(
      { database: null, schema: null, table: MEASURE_TABLE },
      [
        { fieldName: 'sample_value', value: 25.5 },
        { fieldName: 'blockName', value: 'TestMachine' },
      ],
      mysqlDialect,
    );
    await client.query(built.sql, built.params);

    const rows = await client.query(
      `SELECT sample_value, blockName FROM \`${MEASURE_TABLE}\` WHERE blockName = ?`,
      ['TestMachine'],
    );
    expect(rows.rows).toHaveLength(1);
    expect(Number(rows.rows[0].sample_value)).toBeCloseTo(25.5, 5);
  });

  test('IT-22: сохранение прогноза неисправности из JSON', async () => {
    const now = new Date();
    const built = DatabaseQueryBuilder.insert(
      { database: null, schema: null, table: PREDICT_TABLE },
      [
        { fieldName: 'probability_failure', value: 15.5 },
        { fieldName: 'remaining_working_hours', value: 120 },
        { fieldName: 'blockName', value: 'TestMachine' },
        { fieldName: 'timestamp', value: now },
      ],
      mysqlDialect,
    );
    await client.query(built.sql, built.params);

    const rows = await client.query(
      `SELECT probability_failure, remaining_working_hours, blockName
       FROM \`${PREDICT_TABLE}\` WHERE blockName = ?`,
      ['TestMachine'],
    );
    expect(rows.rows).toHaveLength(1);
    expect(Number(rows.rows[0].probability_failure)).toBeCloseTo(15.5, 5);
    expect(Number(rows.rows[0].remaining_working_hours)).toBe(120);
    expect(rows.rows[0].blockName).toBe('TestMachine');
  });

  test('IT-23: ошибка SQL (NOT NULL) обрабатывается DatabaseWorker', async () => {
    const statusEmitter = new StatusEventEmitter();
    const eventEmitter = new EventEmitterTool();
    const frontend = new FrontendDatabaseEventEmmiterTool();
    const outEvent = 'db-out';
    const errEvent = 'db-err';
    eventEmitter.createWorkerEvent(outEvent);
    eventEmitter.createWorkerErrorEvent(errEvent);
    const feEvents = [{ name: 'db-fe', type: EDatabaseEventType.CONNECT_TO_DB }];
    frontend.createEvent(feEvents[0].name);

    const worker = new DatabaseWorker(
      {
        blockId: 50,
        blockName: 'db',
        blockOptions: { isCanUserSendData: false, isDemoMode: false },
        databaseVariant: EDatabaseVariants.MYSQL,
        connectionConfig: mysqlConnectionConfig(),
        queryType: EDatabaseQueryType.INSERT,
        rawQueryConfig: null,
        updateQueryConfig: null,
        insertQueryConfig: {
          typeRequestData: EDataTypes.JSON,
          database: null,
          schema: null,
          table: PREDICT_TABLE,
          values: [
            { fieldName: 'probability_failure', value: 'JSONprobability_failure', isInsertedFromBlock: true },
          ],
        },
        timeRequestSettings: {
          timeRequestOption: ENonRealtimeSettingOption.BY_SIGNAL,
          countRequest: null,
          period: null,
        },
      },
      eventEmitter,
      outEvent,
      errEvent,
      frontend,
      feEvents,
      statusEmitter,
    );

    const errors = [];
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    worker.initialize();
    await waitForCondition(
      () => worker.status === EWorkerStatus.READY || worker.status === EWorkerStatus.CRASH,
      { timeoutMs: 15000 },
    );

    worker.execute();
    await waitForCondition(() => errors.length > 0, { timeoutMs: 15000 });
    worker.stop();
    expect(errors[0].error?.message ?? String(errors[0])).toBeTruthy();
  });

  test('IT-24: disconnect при stop DatabaseWorker', async () => {
    const statusEmitter = new StatusEventEmitter();
    const eventEmitter = new EventEmitterTool();
    const frontend = new FrontendDatabaseEventEmmiterTool();
    eventEmitter.createWorkerEvent('db-out');
    eventEmitter.createWorkerErrorEvent('db-err');
    const feEvents = [{ name: 'db-fe', type: EDatabaseEventType.CONNECT_TO_DB }];
    frontend.createEvent(feEvents[0].name);

    const worker = new DatabaseWorker(
      {
        blockId: 51,
        blockName: 'db-stop',
        blockOptions: { isCanUserSendData: false, isDemoMode: false },
        databaseVariant: EDatabaseVariants.MYSQL,
        connectionConfig: mysqlConnectionConfig(),
        queryType: EDatabaseQueryType.RAW,
        insertQueryConfig: null,
        updateQueryConfig: null,
        rawQueryConfig: {
          typeRequestData: EDataTypes.NOTHING,
          query: 'SELECT 1',
        },
        timeRequestSettings: {
          timeRequestOption: ENonRealtimeSettingOption.ONCE,
          countRequest: null,
          period: null,
        },
      },
      eventEmitter,
      'db-out',
      'db-err',
      frontend,
      feEvents,
      statusEmitter,
    );

    worker.initialize();
    await waitForCondition(() => worker.status === EWorkerStatus.READY);
    worker.stop();
    await waitForCondition(() => worker.status === EWorkerStatus.STOPPED);
  });
});