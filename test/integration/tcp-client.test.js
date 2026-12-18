const { requireElectron } = require('../helpers/paths');
const { createLocalTcpServer } = require('../helpers/local-tcp-server');
const { waitForCondition } = require('../helpers/wait');

const { TcpClientWorker } = requireElectron('tools/workers/network-workers/tcp-client/tcp-client.worker');
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { FrontendTcpClientEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/network/tcp-client-event-emmiter.tool',
);
const { BytesClass } = requireElectron('classes/data-types/bytes/bytes.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');
const { EOnDisconnectActions } = requireElectron('types/project/state/errors/on-disconnect.type');
const { ETcpClientEventType } = requireElectron(
  'types/events/frontend/network/tcp-client-event.type',
);

function createTcpHarness(port, overrides = {}) {
  const statusEmitter = new StatusEventEmitter();
  const eventEmitter = new EventEmitterTool();
  const frontendEmitter = new FrontendTcpClientEventEmmiterTool();
  const outEvent = 'tcp-out';
  const errEvent = 'tcp-err';
  eventEmitter.createWorkerEvent(outEvent);
  eventEmitter.createWorkerErrorEvent(errEvent);

  const frontendEvents = Object.values(ETcpClientEventType).map((type) => ({
    name: `fe-${type}`,
    type,
  }));
  const frontendLog = [];
  for (const { name } of frontendEvents) {
    frontendEmitter.createEvent(name);
    frontendEmitter.on(name, (ev) => frontendLog.push(ev));
  }

  const blockConfig = {
    blockId: 1,
    blockName: 'tcp-client',
    tcpClientHost: '127.0.0.1',
    tcpClientPort: port,
    typeRequestData: EDataTypes.BYTES,
    typeResponseData: EDataTypes.NUMBER,
    blockOptions: { isCanUserSendData: true, isDemoMode: false },
    onDisconnect: {
      action: EOnDisconnectActions.IGNORE,
      isCanUserReconnect: true,
      retryCount: 2,
      ...overrides.onDisconnect,
    },
    ...overrides.blockConfig,
  };

  const worker = new TcpClientWorker(
    blockConfig,
    eventEmitter,
    outEvent,
    errEvent,
    frontendEmitter,
    frontendEvents,
    statusEmitter,
  );

  return {
    worker,
    eventEmitter,
    outEvent,
    errEvent,
    frontendLog,
    statusEmitter,
  };
}

jest.setTimeout(30000);

describe('Интеграция — TCP-клиент (IT-08..IT-13)', () => {
  /** @type {ReturnType<typeof createLocalTcpServer>} */
  let tcpServer;

  beforeEach(async () => {
    tcpServer = createLocalTcpServer();
    await tcpServer.ready;
  });

  afterEach(async () => {
    if (tcpServer) {
      await tcpServer.close();
    }
  });

  test('IT-08: успешное подключение к локальному серверу', async () => {
    const harness = createTcpHarness(tcpServer.port);
    harness.worker.initialize();

    await waitForCondition(
      () => harness.worker.status === EWorkerStatus.READY,
      { message: 'TCP-клиент не перешёл в READY после connect' },
    );
    harness.worker.stop();
  });

  test('IT-09: числовой ответ 25.5 из потока TCP', async () => {
    const harness = createTcpHarness(tcpServer.port);
    const outputs = [];
    harness.eventEmitter.onWorkerEvent(harness.outEvent, (payload) => outputs.push(payload));

    harness.worker.initialize();
    await waitForCondition(() => harness.worker.status === EWorkerStatus.READY);

    tcpServer.send('25.5');

    await waitForCondition(() => outputs.length > 0);
    expect(outputs[0].data.getNativeValue()).toBe(25.5);
    harness.worker.stop();
  });

  test('IT-10: запись пакета BYTES на стороне сервера', async () => {
    const received = [];
    tcpServer.onData((buf) => received.push(buf));

    const harness = createTcpHarness(tcpServer.port);
    harness.worker.initialize();
    await waitForCondition(() => harness.worker.status === EWorkerStatus.READY);

    const payload = Buffer.from('payload-bytes');
    harness.worker.input({
      initiatorId: 99,
      data: new BytesClass(payload),
    });

    await waitForCondition(() => received.length > 0);
    expect(Buffer.concat(received).equals(payload)).toBe(true);
    harness.worker.stop();
  });

  test('IT-11: разрыв соединения сервером', async () => {
    const harness = createTcpHarness(tcpServer.port, {
      onDisconnect: { action: EOnDisconnectActions.IGNORE, isCanUserReconnect: true, retryCount: 0 },
    });
    harness.worker.initialize();
    await waitForCondition(() => harness.worker.status === EWorkerStatus.READY);

    const socket = [...tcpServer.sockets][0];
    expect(socket).toBeDefined();
    socket.destroy();

    await waitForCondition(
      () =>
        tcpServer.sockets.size === 0 ||
        harness.worker.status === EWorkerStatus.STOPPED,
      {
        timeoutMs: 10000,
        message: 'Разрыв соединения не отражён в состоянии клиента или сервера',
      },
    );
    harness.worker.stop();
  });

  test('IT-12: повторное подключение после разрыва', async () => {
    const harness = createTcpHarness(tcpServer.port, {
      onDisconnect: { action: EOnDisconnectActions.IGNORE, isCanUserReconnect: true, retryCount: 3 },
    });
    harness.worker.initialize();
    await waitForCondition(() => harness.worker.status === EWorkerStatus.READY);

    const firstSocket = [...tcpServer.sockets][0];
    expect(firstSocket).toBeDefined();
    firstSocket.destroy();

    await waitForCondition(() => {
      const current = [...tcpServer.sockets].find((s) => !s.destroyed);
      return (
        current != null &&
        current !== firstSocket &&
        harness.worker.status === EWorkerStatus.READY
      );
    }, {
      timeoutMs: 12000,
      message: 'Повторное подключение TCP не установлено',
    });
    harness.worker.stop();
  });

  test('IT-13: ошибка подключения к недоступному порту', async () => {
    const closedServer = createLocalTcpServer();
    await closedServer.ready;
    const deadPort = closedServer.port;
    await closedServer.close();

    const harness = createTcpHarness(deadPort);
    const errorPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Событие ошибки TCP не получено')),
        8000,
      );
      harness.eventEmitter.onWorkerErrorEvent(harness.errEvent, (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
    harness.worker.initialize();

    const errorPayload = await errorPromise;
    expect(errorPayload).toBeDefined();
    harness.worker.stop();
  });
});