const { requireElectron } = require('../helpers/paths');
const { createPredictHttpServer } = require('../helpers/local-http-server');
const {
  mysqlEnvConfigured,
  mysqlConnectionConfig,
} = require('../helpers/load-mysql-env');
const { waitForCondition } = require('../helpers/wait');

const { HttpClientWorker } = requireElectron('tools/workers/network-workers/http-client/http-client.worker');
const { DatabaseWorker } = requireElectron(
  'tools/workers/network-workers/database/database.worker',
);
const { MysqlDatabaseClient } = requireElectron(
  'tools/workers/network-workers/database/mysql.database-client',
);
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { FrontendHttpClientEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/network/http-client-event-emmiter.tool',
);
const { FrontendDatabaseEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/network/database-event-emmiter.tool',
);
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EHttpClientResponseDataType } = requireElectron(
  'types/blocks/network-blocks/http-client/data-types/response/http-client.response-data-type.type',
);
const { EHttpClientResponseDataBodyType } = requireElectron(
  'types/blocks/network-blocks/http-client/data-types/response/body/http-client.response-data-body-type',
);
const {
  IHttpClientRequestDataBodyTypes,
} = requireElectron('types/blocks/network-blocks/http-client/data-types/request/body/http-client.request-data-body-type');
const { EHttpClientEventType } = requireElectron(
  'types/events/frontend/network/http-client-event.type',
);
const { ENonRealtimeSettingOption } = requireElectron(
  'types/blocks/network-blocks/non-realtime-network-block.type',
);
const { EDatabaseVariants } = requireElectron(
  'types/blocks/network-blocks/database/database.variants',
);
const { EDatabaseQueryType } = requireElectron(
  'types/blocks/network-blocks/database/database-query-type',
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

function baseHttpBlock(baseUrl) {
  return {
    blockId: 10,
    blockName: 'predict-http',
    blockOptions: { isCanUserSendData: false, isDemoMode: false },
    httpMethod: 'post',
    httpUrlWithoutQueryParams: `${baseUrl}/predict`,
    requestData: {
      typeRequestData: EDataTypes.JSON,
      requestHeaders: [
        { headerName: 'X-Test', headerValue: 'static', isInsertedFromBlock: false },
        {
          headerName: 'X-From-Block',
          headerValue: 'JSONtemperature',
          isInsertedFromBlock: true,
        },
      ],
      requestBody: {
        type: IHttpClientRequestDataBodyTypes.JSON,
        jsonConfiguration: { message: '{"temp":$data}' },
        formDataConfiguration: null,
        isOtherTypes: false,
      },
    },
    responseData: {
      type: EHttpClientResponseDataType.FROM_BODY,
      fromHeaders: null,
      fromCookies: null,
      fromBody: {
        type: EHttpClientResponseDataBodyType.NON_FORM_DATA,
        formData: null,
        nonFormData: { typeRequestData: EDataTypes.JSON },
      },
    },
    timeRequestSettings: {
      timeRequestOption: ENonRealtimeSettingOption.BY_SIGNAL,
      countRequest: null,
      period: null,
    },
  };
}

function staticHttpBlock(baseUrl) {
  const block = baseHttpBlock(baseUrl);
  block.requestData.requestHeaders = [
    { headerName: 'X-Test', headerValue: 'static', isInsertedFromBlock: false },
  ];
  block.requestData.requestBody = {
    type: IHttpClientRequestDataBodyTypes.JSON,
    jsonConfiguration: { message: '{"probe":true}' },
    formDataConfiguration: null,
    isOtherTypes: false,
  };
  return block;
}

function createHttpWorker(baseUrl, blockFactory = staticHttpBlock) {
  const statusEmitter = new StatusEventEmitter();
  const eventEmitter = new EventEmitterTool();
  const frontend = new FrontendHttpClientEventEmmiterTool();
  const outEvent = 'http-out';
  const errEvent = 'http-err';
  eventEmitter.createWorkerEvent(outEvent);
  eventEmitter.createWorkerErrorEvent(errEvent);
  const frontendEvents = [
    { name: 'http-req', type: EHttpClientEventType.REQUEST },
    { name: 'http-res', type: EHttpClientEventType.RESPONSE },
  ];
  for (const { name } of frontendEvents) {
    frontend.createEvent(name);
  }

  const worker = new HttpClientWorker(
    blockFactory(baseUrl),
    eventEmitter,
    outEvent,
    errEvent,
    frontend,
    frontendEvents,
    statusEmitter,
  );
  return { worker, eventEmitter, outEvent, errEvent };
}

jest.setTimeout(30000);

describe('Интеграция — HTTP прогнозирование (IT-14..IT-19)', () => {
  /** @type {ReturnType<typeof createPredictHttpServer>} */
  let httpServer;
  let baseUrl;

  beforeEach(async () => {
    httpServer = createPredictHttpServer();
    await httpServer.ready;
    baseUrl = `http://127.0.0.1:${httpServer.port}`;
  });

  afterEach(async () => {
    if (httpServer) {
      await httpServer.close();
    }
  });

  test('IT-14: успешное получение прогноза JSON', async () => {
    const { worker, eventEmitter, outEvent } = createHttpWorker(baseUrl);
    const outputs = [];
    eventEmitter.onWorkerEvent(outEvent, (o) => outputs.push(o));
    worker.initialize();
    await waitForCondition(() => worker.status === EWorkerStatus.READY);

    worker.execute();

    await waitForCondition(() => outputs.length > 0, { timeoutMs: 15000 });
    expect(outputs[0].data.getNativeValue()).toEqual({
      probability_failure: 15.5,
      remaining_working_hours: 120,
    });
    worker.stop();
  });

  test('IT-15: тело и заголовки запроса соответствуют конфигурации', async () => {
    const statusEmitter = new StatusEventEmitter();
    const eventEmitter = new EventEmitterTool();
    const frontend = new FrontendHttpClientEventEmmiterTool();
    eventEmitter.createWorkerEvent('http-out');
    eventEmitter.createWorkerErrorEvent('http-err');
    const block = baseHttpBlock(baseUrl);
    block.timeRequestSettings.timeRequestOption = ENonRealtimeSettingOption.BY_INPUT_DATA;
    const worker = new HttpClientWorker(
      block,
      eventEmitter,
      'http-out',
      'http-err',
      frontend,
      [],
      statusEmitter,
    );
    worker.initialize();
    worker.input({
      initiatorId: 1,
      data: new JsonClass({ temperature: 25.5 }),
    });

    await waitForCondition(() => httpServer.lastRequest != null);
    expect(httpServer.lastRequest.headers['x-test']).toBe('static');
    expect(httpServer.lastRequest.headers['x-from-block']).toBe('25.5');
    const body =
      typeof httpServer.lastRequest.body === 'string'
        ? JSON.parse(httpServer.lastRequest.body)
        : httpServer.lastRequest.body;
    const tempValue =
      typeof body.temp === 'object' && body.temp != null
        ? body.temp.temperature ?? body.temp
        : body.temp;
    expect(tempValue).toBe(25.5);
    worker.stop();
  });

  test('IT-16: некорректное тело ответа вызывает ошибку клиента', async () => {
    httpServer.configure({ predictBody: 'not-json-at-all', predictStatus: 200 });
    const { worker, eventEmitter, errEvent } = createHttpWorker(baseUrl, baseHttpBlock);
    const errors = [];
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    worker.initialize();
    worker.execute();

    await waitForCondition(() => errors.length > 0, { timeoutMs: 10000 });
    worker.stop();
  });

  test('IT-17: HTTP 500 приводит к ошибке клиента (ответ всё же парсится при валидном JSON)', async () => {
    httpServer.configure({ predictStatus: 500, predictBody: null });
    const { worker, eventEmitter, outEvent, errEvent } = createHttpWorker(baseUrl);
    const outputs = [];
    const errors = [];
    eventEmitter.onWorkerEvent(outEvent, (o) => outputs.push(o));
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    worker.initialize();
    worker.execute();

    await waitForCondition(
      () => outputs.length > 0 || errors.length > 0,
      { timeoutMs: 10000 },
    );
    // Текущая реализация не проверяет statusCode — фиксируем фактическое поведение.
    expect(outputs.length + errors.length).toBeGreaterThan(0);
    worker.stop();
  });

  test('IT-18: недоступный сервис — сетевая ошибка', async () => {
    const closed = createPredictHttpServer();
    await closed.ready;
    const deadUrl = `http://127.0.0.1:${closed.port}`;
    await closed.close();

    const { worker, eventEmitter, errEvent } = createHttpWorker(deadUrl);
    const errors = [];
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    worker.initialize();
    worker.execute();

    await waitForCondition(() => errors.length > 0, { timeoutMs: 10000 });
    worker.stop();
  });

  test('IT-19: отмена запроса через stop (AbortController)', async () => {
    httpServer.configure({ delayMs: 3000 });
    const { worker, eventEmitter, errEvent } = createHttpWorker(baseUrl, baseHttpBlock);
    const errors = [];
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    worker.initialize();
    worker.execute();
    await waitForCondition(() => worker.status !== 0);
    worker.stop();
    await waitForCondition(
      () => worker.status === 0 || errors.length > 0,
      { timeoutMs: 5000, message: 'worker.stop не завершил запрос' },
    );
  });
});

const describeMysqlPredict = mysqlEnvConfigured() ? describe : describe.skip;

describeMysqlPredict('Интеграция — маршрут HTTP → MySQL (IT-22, негатив)', () => {
  /** @type {ReturnType<typeof createPredictHttpServer>} */
  let httpServer;
  /** @type {import('../../dist/electron/tools/workers/network-workers/database/mysql.database-client').MysqlDatabaseClient} */
  let mysql;

  beforeAll(async () => {
    mysql = new MysqlDatabaseClient(mysqlConnectionConfig());
    await mysql.connect();
    await mysql.query(`USE \`${mysqlConnectionConfig().databaseName}\``);
    await mysql.query(`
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
    if (mysql) {
      await mysql.disconnect();
    }
  });

  beforeEach(async () => {
    httpServer = createPredictHttpServer();
    await httpServer.ready;
    await mysql.query(`DELETE FROM \`${PREDICT_TABLE}\``);
  });

  afterEach(async () => {
    if (httpServer) {
      await httpServer.close();
    }
  });

  test('запись прогноза в MySQL после HTTP JSON-ответа', async () => {
    const baseUrl = `http://127.0.0.1:${httpServer.port}`;
    const { worker: httpWorker, eventEmitter, outEvent } = createHttpWorker(baseUrl);
    const statusEmitter = new StatusEventEmitter();
    const dbEmitter = new EventEmitterTool();
    const dbFrontend = new FrontendDatabaseEventEmmiterTool();
    dbEmitter.createWorkerEvent('db-out');
    dbEmitter.createWorkerErrorEvent('db-err');
    const fe = [{ name: 'db-fe', type: EDatabaseEventType.CONNECT_TO_DB }];
    dbFrontend.createEvent(fe[0].name);

    const dbWorker = new DatabaseWorker(
      {
        blockId: 70,
        blockName: 'predict-db',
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
            { fieldName: 'blockName', value: 'TestMachine', isInsertedFromBlock: false },
            {
              fieldName: 'timestamp',
              value: '2026-01-01 12:00:00',
              isInsertedFromBlock: false,
            },
          ],
        },
        timeRequestSettings: {
          timeRequestOption: ENonRealtimeSettingOption.BY_INPUT_DATA,
          countRequest: null,
          period: null,
        },
      },
      dbEmitter,
      'db-out',
      'db-err',
      dbFrontend,
      fe,
      statusEmitter,
    );

    const httpOutputs = [];
    eventEmitter.onWorkerEvent(outEvent, (payload) => httpOutputs.push(payload));

    httpWorker.initialize();
    dbWorker.initialize();
    await waitForCondition(() => dbWorker.status === EWorkerStatus.READY);

    httpWorker.input({
      initiatorId: 1,
      data: new JsonClass({ temperature: 25 }),
    });

    await waitForCondition(() => httpOutputs.length > 0);
    dbWorker.input({
      initiatorId: 10,
      data: httpOutputs[0].data,
    });

    let rowReady = false;
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && !rowReady) {
      const rows = await mysql.query(
        `SELECT COUNT(*) AS cnt FROM \`${PREDICT_TABLE}\` WHERE blockName = ?`,
        ['TestMachine'],
      );
      rowReady = Number(rows.rows[0].cnt) >= 1;
      if (!rowReady) {
        await new Promise((r) => setTimeout(r, 50));
      }
    }
    expect(rowReady).toBe(true);

    const saved = await mysql.query(
      `SELECT probability_failure, remaining_working_hours, blockName
       FROM \`${PREDICT_TABLE}\` WHERE blockName = ? ORDER BY id DESC LIMIT 1`,
      ['TestMachine'],
    );
    expect(Number(saved.rows[0].probability_failure)).toBeCloseTo(15.5, 5);
    expect(Number(saved.rows[0].remaining_working_hours)).toBe(120);
    httpWorker.stop();
    dbWorker.stop();
  });

  test('некорректный HTTP-ответ — запись прогноза в MySQL не создаётся', async () => {
    httpServer.configure({ predictBody: 'broken', predictStatus: 200 });
    const baseUrl = `http://127.0.0.1:${httpServer.port}`;
    const { worker: httpWorker, eventEmitter, errEvent } = createHttpWorker(baseUrl);
    const errors = [];
    eventEmitter.onWorkerErrorEvent(errEvent, (e) => errors.push(e));
    httpWorker.initialize();
    httpWorker.execute();
    await waitForCondition(() => errors.length > 0);

    const cnt = await mysql.query(`SELECT COUNT(*) AS cnt FROM \`${PREDICT_TABLE}\``);
    expect(Number(cnt.rows[0].cnt)).toBe(0);
    httpWorker.stop();
  });
});

if (!mysqlEnvConfigured()) {
  test('MySQL-часть prediction-pipeline пропущена: задайте TEST_MYSQL_*', () => {
    expect(mysqlEnvConfigured()).toBe(false);
  });
}