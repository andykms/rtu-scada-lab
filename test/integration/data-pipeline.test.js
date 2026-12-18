const { requireElectron } = require('../helpers/paths');
const { createFakeQueueWorker } = require('../helpers/fake-worker');
const { emptyControlFilters } = require('../helpers/control-filters');
const { waitForCondition } = require('../helpers/wait');

const { OrchestratorTool } = requireElectron('tools/orchestrator/orchestrator.tool');
const { MessageQueueTool } = requireElectron('tools/message-queue/message-queue.tool');
const { ControlTool } = requireElectron('tools/control/control.tool');
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { DebugEventEmitter } = requireElectron('tools/event-emitter/debug-event-emitter.tool');
const { ControlEventEmitter } = requireElectron('tools/event-emitter/control-event-emitter.tool');
const { ConverterWorker } = requireElectron('tools/workers/internal-workers/converter/converter.worker');
const { FrontendConverterEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/internal/converter-event-emmiter.tool',
);
const { OutputWorkerData } = requireElectron(
  'classes/workers/output-worker-data/output-worker-data.class',
);
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');
const { EWorkerBlockType } = requireElectron('types/workers/worker-block-types.type');
const { EControlChannel } = requireElectron('types/services/control/control-channel.type');
const { EControlActionType } = requireElectron('types/services/control/control-action-type.type');
const { EControlActionWhen } = requireElectron('types/services/control/control-action-when.type');
const { EDebugEventType } = requireElectron('types/events/electron/debug-event.type');

const SOURCE_EVENT = 'source-output';
const CONVERTER_EVENT = 'converter-output';
const MQ_ERR = 'mq-error';
const MQ_SEND = 'mq-send';
const MQ_GIVE = 'mq-give';
const ORCH_ERR = 'orch-error';
const ORCH_SEND = 'orch-send';
const ORCH_GIVE = 'orch-give';
const EMERGENCY = 'control-emergency';
const WARNING = 'control-warning';

const EDGES_BRANCH = { 1: [2, 3], 2: [], 3: [], 4: [] };

function numberFilters() {
  return {
    ...emptyControlFilters(),
    numberConfig: {
      moreOrEqualThan: 15,
      lessOrEqualThan: 35,
      moreThan: null,
      lessThan: null,
      equal: null,
    },
  };
}

function watchAction(when, type, message) {
  return {
    blockId: 1,
    channel: EControlChannel.OUTPUT,
    dataType: EDataTypes.NUMBER,
    filters: numberFilters(),
    rules: [{ when, actions: [{ type, sendToBlock: null, stopBlockIds: null, message }] }],
  };
}

function emptyConverterFilter() {
  return {
    stringTypeConfig: null,
    numberTypeConfig: null,
    jsonTypeConfig: null,
    booleanTypeConfig: null,
  };
}

function createConverterBlock(blockId = 4) {
  return {
    blockId,
    blockName: 'converter',
    inputDataType: EDataTypes.STRING,
    convertTypeConfig: {
      inputTypeString: { outputType: EDataTypes.NUMBER, arrayStringsConfig: null },
    },
    convertValueConfig: { stringTypeConfig: [], numberTypeConfig: [] },
    filterConfig: emptyConverterFilter(),
  };
}

/**
 * @param {{
 *   edges?: Record<number, number[]>,
 *   workers?: import('../../dist/electron/types/message-queue/queue-worker.type').IQueueWorker[],
 *   controlConfig?: { watches: unknown[] },
 *   workerEvents?: string[],
 * }} options
 */
function createPipeline(options = {}) {
  const edges = options.edges ?? EDGES_BRANCH;
  const workers = options.workers ?? [];
  const workerEvents = options.workerEvents ?? [SOURCE_EVENT];
  const statusEmitter = options.statusEmitter ?? new StatusEventEmitter();
  const debugEmitter = new DebugEventEmitter();
  const workerEventEmitter = options.workerEventEmitter ?? new EventEmitterTool();
  const controlEventEmitter = new ControlEventEmitter();

  const ownsWorkerEmitter = !options.workerEventEmitter;
  for (const name of workerEvents) {
    if (ownsWorkerEmitter) {
      workerEventEmitter.createWorkerEvent(name);
    }
  }

  const messageQueue = new MessageQueueTool(
    statusEmitter,
    debugEmitter,
    workers,
    MQ_ERR,
    MQ_SEND,
    MQ_GIVE,
  );
  const orchestrator = new OrchestratorTool(
    edges,
    messageQueue,
    debugEmitter,
    ORCH_ERR,
    ORCH_SEND,
    ORCH_GIVE,
  );
  const control = new ControlTool(
    options.controlConfig ?? { watches: [] },
    orchestrator,
    workerEventEmitter,
    workerEvents,
    controlEventEmitter,
    EMERGENCY,
    WARNING,
    workers,
  );

  return {
    statusEmitter,
    debugEmitter,
    workerEventEmitter,
    controlEventEmitter,
    messageQueue,
    orchestrator,
    control,
  };
}

async function emitSourceOutput(workerEventEmitter, blockId, data) {
  const output = new OutputWorkerData(
    { blockId, blockName: blockId === 1 ? 'source' : `block-${blockId}` },
    data,
  );
  await workerEventEmitter.emitWorkerEvent(SOURCE_EVENT, output);
}

function createReceivers() {
  return [
    createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER }),
    createFakeQueueWorker({ blockId: 3, typeRequestData: EDataTypes.NUMBER }),
  ];
}

describe('Интеграция — конвейер данных (IT-01..IT-07)', () => {
  test('IT-01: допустимый пакет 25 проходит контроль и доходит до получателей', async () => {
    const receivers = createReceivers();
    const { workerEventEmitter } = createPipeline({
      workers: receivers,
      controlConfig: { watches: [] },
    });

    await emitSourceOutput(workerEventEmitter, 1, new NumberClass(25));

    await waitForCondition(
      () =>
        receivers[0].input.mock.calls.length >= 1 &&
        receivers[1].input.mock.calls.length >= 1,
    );
    expect(receivers[0].input.mock.calls[0][0].data.getNativeValue()).toBe(25);
    expect(receivers[1].input.mock.calls[0][0].data.getNativeValue()).toBe(25);
  });

  test('IT-02: разветвление — два получателя с идентичными данными', async () => {
    const receivers = createReceivers();
    const { workerEventEmitter } = createPipeline({ workers: receivers });

    await emitSourceOutput(workerEventEmitter, 1, new NumberClass(18));

    await waitForCondition(() => receivers.every((w) => w.input.mock.calls.length === 1));
    const v2 = receivers[0].input.mock.calls[0][0].data.getNativeValue();
    const v3 = receivers[1].input.mock.calls[0][0].data.getNativeValue();
    expect(v2).toBe(18);
    expect(v3).toBe(18);
    expect(receivers[0].input).toHaveBeenCalledTimes(1);
    expect(receivers[1].input).toHaveBeenCalledTimes(1);
  });

  test('IT-03: WARNING при значении 40 и продолжение маршрутизации', async () => {
    const receivers = createReceivers();
    const warningHandler = jest.fn();
    const { workerEventEmitter, controlEventEmitter } = createPipeline({
      workers: receivers,
      controlConfig: {
        watches: [
          watchAction(EControlActionWhen.MISMATCH, EControlActionType.WARNING, 'Вне диапазона'),
        ],
      },
    });
    controlEventEmitter.on(WARNING, warningHandler);

    await emitSourceOutput(workerEventEmitter, 1, new NumberClass(40));

    await waitForCondition(() => warningHandler.mock.calls.length > 0);
    const warning = warningHandler.mock.calls[0][0];
    expect(warning.workerId).toBe(1);
    expect(warning.data.getNativeValue()).toBe(40);
    expect(warning.message).toBe('Вне диапазона');

    await waitForCondition(() => receivers[0].input.mock.calls.length > 0);
    expect(receivers[0].input.mock.calls[0][0].data.getNativeValue()).toBe(40);
  });

  test('IT-04: EXTREME_MESSAGE останавливает передачу получателям', async () => {
    const receivers = createReceivers();
    const emergencyHandler = jest.fn();
    const { workerEventEmitter, controlEventEmitter } = createPipeline({
      workers: receivers,
      controlConfig: {
        watches: [
          watchAction(
            EControlActionWhen.MISMATCH,
            EControlActionType.EXTREME_MESSAGE,
            'Авария',
          ),
        ],
      },
    });
    controlEventEmitter.on(EMERGENCY, emergencyHandler);

    await emitSourceOutput(workerEventEmitter, 1, new NumberClass(50));

    await waitForCondition(() => emergencyHandler.mock.calls.length > 0);
    expect(receivers[0].input).not.toHaveBeenCalled();
    expect(receivers[1].input).not.toHaveBeenCalled();
  });

  test('IT-05: буферизация трёх пакетов до READY получателя (FIFO)', async () => {
    const receiver = createFakeQueueWorker({
      blockId: 2,
      status: EWorkerStatus.PROCESSES,
      typeRequestData: EDataTypes.NUMBER,
    });
    const { workerEventEmitter, statusEmitter, orchestrator } = createPipeline({
      edges: { 1: [2], 2: [] },
      workers: [receiver],
    });

    await orchestrator.sendData({
      blockId: 1,
      blockName: 'source',
      timestamp: new Date(),
      data: new NumberClass(10),
    });
    await orchestrator.sendData({
      blockId: 1,
      blockName: 'source',
      timestamp: new Date(),
      data: new NumberClass(20),
    });
    await orchestrator.sendData({
      blockId: 1,
      blockName: 'source',
      timestamp: new Date(),
      data: new NumberClass(30),
    });
    expect(receiver.input).not.toHaveBeenCalled();

    const eventName = statusEmitter.eventNameByBlockConfig(receiver.blockConfig);
    const readyEvent = (status) =>
      statusEmitter.emit(eventName, {
        status,
        blockConfig: receiver.blockConfig,
      });

    await readyEvent(EWorkerStatus.READY);
    await waitForCondition(() => receiver.input.mock.calls.length >= 1);
    expect(receiver.input.mock.calls[0][0].data.getNativeValue()).toBe(10);

    await readyEvent(EWorkerStatus.READY);
    await waitForCondition(() => receiver.input.mock.calls.length >= 2);
    expect(receiver.input.mock.calls[1][0].data.getNativeValue()).toBe(20);

    await readyEvent(EWorkerStatus.READY);
    await waitForCondition(() => receiver.input.mock.calls.length >= 3);
    expect(receiver.input.mock.calls[2][0].data.getNativeValue()).toBe(30);
  });

  test('IT-06: несовместимый тип — строка не передаётся числовому получателю', async () => {
    const receiver = createFakeQueueWorker({
      blockId: 2,
      blockType: EWorkerBlockType.CONVERTER,
      typeRequestData: EDataTypes.NUMBER,
    });
    const onDebugError = jest.fn();
    const { orchestrator, debugEmitter } = createPipeline({
      edges: { 1: [2], 2: [] },
      workers: [receiver],
    });
    debugEmitter.on(MQ_ERR, onDebugError);

    await orchestrator.sendData({
      blockId: 1,
      blockName: 'source',
      timestamp: new Date(),
      data: new StringClass('text'),
    });

    await waitForCondition(() => onDebugError.mock.calls.length > 0);
    expect(receiver.input).not.toHaveBeenCalled();
    expect(onDebugError.mock.calls[0][0].type).toBe(EDebugEventType.ERROR);
  });

  test('IT-07: ConverterWorker STRING→NUMBER и доставка 25.5 получателю', async () => {
    const statusEmitter = new StatusEventEmitter();
    const workerEventEmitter = new EventEmitterTool();
    workerEventEmitter.createWorkerEvent(SOURCE_EVENT);
    workerEventEmitter.createWorkerEvent(CONVERTER_EVENT);

    const frontend = new FrontendConverterEventEmmiterTool();
    const converter = new ConverterWorker(
      createConverterBlock(4),
      workerEventEmitter,
      CONVERTER_EVENT,
      'converter-error',
      frontend,
      [],
      statusEmitter,
    );
    converter.initialize();

    const receiver = createFakeQueueWorker({
      blockId: 2,
      typeRequestData: EDataTypes.NUMBER,
    });

    createPipeline({
      edges: { 1: [4], 4: [2] },
      workers: [converter, receiver],
      workerEvents: [SOURCE_EVENT, CONVERTER_EVENT],
      workerEventEmitter,
      statusEmitter,
    });

    await emitSourceOutput(workerEventEmitter, 1, new StringClass('25.5'));

    await waitForCondition(
      () => receiver.input.mock.calls.length > 0,
      { message: 'Получатель не получил преобразованное число' },
    );
    expect(receiver.input.mock.calls[0][0].data.getNativeValue()).toBe(25.5);
    expect(receiver.input.mock.calls[0][0].data.dataType).toBe(EDataTypes.NUMBER);
  });
});