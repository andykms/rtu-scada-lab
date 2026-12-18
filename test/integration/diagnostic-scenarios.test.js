const { requireElectron } = require('../helpers/paths');
const { createFakeQueueWorker } = require('../helpers/fake-worker');
const { waitForCondition } = require('../helpers/wait');

const { ScenariosTool } = requireElectron('tools/scenarios/scenarios.tool');
const { OrchestratorTool } = requireElectron('tools/orchestrator/orchestrator.tool');
const { MessageQueueTool } = requireElectron('tools/message-queue/message-queue.tool');
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { DebugEventEmitter } = requireElectron('tools/event-emitter/debug-event-emitter.tool');
const { ScenarioEventEmitter } = requireElectron('tools/event-emitter/scenario-event-emitter.tool');
const { ConverterWorker } = requireElectron('tools/workers/internal-workers/converter/converter.worker');
const { FrontendConverterEventEmmiterTool } = requireElectron(
  'tools/event-emitter/frontend-event-emitters/internal/converter-event-emmiter.tool',
);
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');
const { EWorkerBlockType } = requireElectron('types/workers/worker-block-types.type');
const { EScenarioActionType } = requireElectron('types/scanarios/scenario-action-type.type');
const { EScenarioExpectConditionKind } = requireElectron(
  'types/scanarios/expect/scenario-expect-condition-kind.type',
);
const { EScenarioBlockReceivedCheckKind } = requireElectron(
  'types/scanarios/expect/scenario-block-received-check-kind.type',
);
const {
  EScenarioNumberFilterKind,
} = requireElectron('types/scanarios/expect/filters/scenario-number-filter.type');

const WORKER_OUT = 'producer-out';
const CONVERTER_OUT = 'converter-out';
const SC_START = 'scenario-start';
const SC_ACTION = 'scenario-action';
const SC_END = 'scenario-end';

function numberPayload(value) {
  return {
    dataType: EDataTypes.NUMBER,
    numberValue: value,
    stringValue: null,
    booleanValue: null,
    arrayNumbersValue: [],
    arrayStringsValue: [],
    bytesBase64: null,
    jsonValue: null,
  };
}

function stringPayload(value) {
  return {
    dataType: EDataTypes.STRING,
    numberValue: null,
    stringValue: value,
    booleanValue: null,
    arrayNumbersValue: [],
    arrayStringsValue: [],
    bytesBase64: null,
    jsonValue: null,
  };
}

function expectNumberEq(blockId, value) {
  return {
    conditions: [
      {
        negate: false,
        operatorBefore: null,
        kind: EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA,
        errorOccurred: null,
        blockReceived: {
          blockId,
          checkKind: EScenarioBlockReceivedCheckKind.TYPED,
          order: null,
          typedFilters: {
            dataType: EDataTypes.NUMBER,
            numberFilters: [{ kind: EScenarioNumberFilterKind.EQUAL, value }],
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
}

function emptyConverterFilter() {
  return {
    stringTypeConfig: null,
    numberTypeConfig: null,
    jsonTypeConfig: null,
    booleanTypeConfig: null,
  };
}

function createConverterWorker(blockId, workerEventEmitter, statusEmitter) {
  const frontend = new FrontendConverterEventEmmiterTool();
  const worker = new ConverterWorker(
    {
      blockId,
      blockName: `converter-${blockId}`,
      inputDataType: EDataTypes.STRING,
      convertTypeConfig: {
        inputTypeString: { outputType: EDataTypes.NUMBER, arrayStringsConfig: null },
      },
      convertValueConfig: { stringTypeConfig: [], numberTypeConfig: [] },
      filterConfig: emptyConverterFilter(),
    },
    workerEventEmitter,
    CONVERTER_OUT,
    'converter-err',
    frontend,
    [],
    statusEmitter,
  );
  worker.initialize();
  return worker;
}

function createControllableWorker(blockId) {
  const worker = createFakeQueueWorker({
    blockId,
    blockType: EWorkerBlockType.INDICATORS,
    typeRequestData: EDataTypes.NUMBER,
  });
  worker.continue = jest.fn(() => {
    worker.status = EWorkerStatus.READY;
  });
  worker.stop = jest.fn(() => {
    worker.status = EWorkerStatus.STOPPED;
  });
  return worker;
}

function createScenarioHarness({
  scenarios,
  edges,
  workers,
  workerEvents,
  workerEventEmitter: sharedWorkerEmitter,
  statusEmitter: sharedStatusEmitter,
}) {
  const statusEmitter = sharedStatusEmitter ?? new StatusEventEmitter();
  const debugEmitter = new DebugEventEmitter();
  const workerEventEmitter = sharedWorkerEmitter ?? new EventEmitterTool();
  const scenarioEventEmitter = new ScenarioEventEmitter();
  const ownsEmitter = !sharedWorkerEmitter;

  for (const eventName of workerEvents) {
    if (ownsEmitter) {
      workerEventEmitter.createWorkerEvent(eventName);
    }
  }

  const mq = new MessageQueueTool(
    statusEmitter,
    debugEmitter,
    workers,
    'mq-error',
    'mq-send',
    'mq-give',
  );
  const orchestrator = new OrchestratorTool(
    edges,
    mq,
    debugEmitter,
    'orch-error',
    'orch-send',
    'orch-give',
  );

  for (const eventName of workerEvents) {
    workerEventEmitter.onWorkerEvent(eventName, async (data) => {
      await orchestrator.sendData(data);
    });
  }

  const scenariosTool = new ScenariosTool(
    scenarios,
    orchestrator,
    workerEventEmitter,
    workerEvents,
    [],
    workers,
    scenarioEventEmitter,
    {
      startEventName: SC_START,
      actionEventName: SC_ACTION,
      endEventName: SC_END,
    },
  );

  return {
    scenariosTool,
    workerEventEmitter,
    scenarioEventEmitter,
    orchestrator,
    statusEmitter,
  };
}

jest.setTimeout(30000);

describe('Интеграция — диагностические сценарии (IT-25..IT-32)', () => {
  test('IT-25: успешный сценарий — simulate и EXPECT', async () => {
    const producer = createFakeQueueWorker({ blockId: 1, typeRequestData: EDataTypes.NUMBER });
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });
    const scenario = {
      scenarioId: 25,
      scenarioName: 'success-path',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
              simulateDataFromBlock: { blockId: 1, payload: numberPayload(25) },
            },
            {
              actionType: EScenarioActionType.EXPECT,
              expect: expectNumberEq(2, 25),
            },
          ],
        },
      ],
    };

    const { scenariosTool } = createScenarioHarness({
      scenarios: [scenario],
      edges: { 1: [2] },
      workers: [producer, receiver],
      workerEvents: [WORKER_OUT],
    });

    const result = await scenariosTool.start(25);
    expect(result.passed).toBe(true);
    expect(result.scenarioId).toBe(25);
  });

  test('IT-26: неуспешный сценарий — неверное значение', async () => {
    const producer = createFakeQueueWorker({ blockId: 1, typeRequestData: EDataTypes.NUMBER });
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });
    const scenario = {
      scenarioId: 26,
      scenarioName: 'fail-path',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
              simulateDataFromBlock: { blockId: 1, payload: numberPayload(30) },
            },
            {
              actionType: EScenarioActionType.EXPECT,
              expect: expectNumberEq(2, 25),
            },
          ],
        },
      ],
    };

    const { scenariosTool } = createScenarioHarness({
      scenarios: [scenario],
      edges: { 1: [2] },
      workers: [producer, receiver],
      workerEvents: [WORKER_OUT],
    });

    const result = await scenariosTool.start(26);
    expect(result.passed).toBe(false);
  }, 20000);

  test(
    'IT-27: отсутствие ожидаемого пакета — таймаут EXPECT',
    async () => {
      const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });
      const scenario = {
        scenarioId: 27,
        scenarioName: 'missing-packet',
        runOnAppStart: false,
        userCanInitiate: true,
        steps: [
          {
            actions: [
              {
                actionType: EScenarioActionType.EXPECT,
                expect: expectNumberEq(2, 25),
              },
            ],
          },
        ],
      };

      const { scenariosTool } = createScenarioHarness({
        scenarios: [scenario],
        edges: { 1: [2] },
        workers: [receiver],
        workerEvents: [WORKER_OUT],
      });

      const result = await scenariosTool.start(27);
      expect(result.passed).toBe(false);
    },
    20000,
  );

  test('IT-28: два шага выполняются по порядку', async () => {
    const producer = createFakeQueueWorker({ blockId: 1, typeRequestData: EDataTypes.NUMBER });
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });
    const actionLog = [];
    const scenario = {
      scenarioId: 28,
      scenarioName: 'ordered-steps',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
              simulateDataFromBlock: { blockId: 1, payload: numberPayload(10) },
            },
          ],
        },
        {
          actions: [
            {
              actionType: EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
              simulateDataFromBlock: { blockId: 1, payload: numberPayload(20) },
            },
          ],
        },
      ],
    };

    const { scenariosTool, scenarioEventEmitter } = createScenarioHarness({
      scenarios: [scenario],
      edges: { 1: [2] },
      workers: [producer, receiver],
      workerEvents: [WORKER_OUT],
    });
    scenarioEventEmitter.on(SC_ACTION, (ev) => actionLog.push(ev.stepIndex));

    await scenariosTool.start(28);
    const stepIndexes = actionLog.filter((v) => v != null);
    expect(stepIndexes[0]).toBe(0);
    expect(stepIndexes[stepIndexes.length - 1]).toBe(1);
    expect(stepIndexes.some((i) => i === 0)).toBe(true);
    expect(stepIndexes.some((i) => i === 1)).toBe(true);
  });

  test('IT-29: MOCK_BLOCK подменяет выход преобразователя', async () => {
    const workerEventEmitter = new EventEmitterTool();
    workerEventEmitter.createWorkerEvent(CONVERTER_OUT);
    const statusEmitter = new StatusEventEmitter();
    const converter = createConverterWorker(4, workerEventEmitter, statusEmitter);
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });

    const scenario = {
      scenarioId: 29,
      scenarioName: 'mock-output',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.MOCK_BLOCK,
              mockBlock: { blockId: 4, payload: numberPayload(77) },
            },
          ],
        },
        {
          actions: [
            {
              actionType: EScenarioActionType.SEND_DATA_TO_BLOCK,
              sendDataToBlock: { blockId: 4, payload: stringPayload('1') },
            },
          ],
        },
        {
          actions: [
            {
              actionType: EScenarioActionType.EXPECT,
              expect: expectNumberEq(2, 77),
            },
          ],
        },
      ],
    };

    const { scenariosTool } = createScenarioHarness({
      scenarios: [scenario],
      edges: { 4: [2] },
      workers: [converter, receiver],
      workerEvents: [CONVERTER_OUT],
      workerEventEmitter,
      statusEmitter,
    });

    const result = await scenariosTool.start(29);
    expect(result.passed).toBe(true);
  });

  test('IT-30: после сценария подмена MOCK снимается', async () => {
    const workerEventEmitter = new EventEmitterTool();
    workerEventEmitter.createWorkerEvent(CONVERTER_OUT);
    const statusEmitter = new StatusEventEmitter();
    const converter = createConverterWorker(4, workerEventEmitter, statusEmitter);
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });

    const scenario = {
      scenarioId: 30,
      scenarioName: 'mock-clear',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.MOCK_BLOCK,
              mockBlock: { blockId: 4, payload: numberPayload(77) },
            },
          ],
        },
      ],
    };

    const harness = createScenarioHarness({
      scenarios: [scenario],
      edges: { 4: [2] },
      workers: [converter, receiver],
      workerEvents: [CONVERTER_OUT],
      workerEventEmitter,
      statusEmitter,
    });

    await harness.scenariosTool.start(30);

    await harness.orchestrator.forcedSendData(4, {
      blockId: 4,
      blockName: 'converter-4',
      timestamp: new Date(),
      data: new StringClass('5'),
    });
    await waitForCondition(() => receiver.input.mock.calls.length > 0, {
      timeoutMs: 10000,
      message: 'Получатель не получил данные после снятия MOCK',
    });
    expect(receiver.input.mock.calls[0][0].data.getNativeValue()).toBe(5);
  });

  test('IT-31: DISABLE_BLOCKS и ENABLE_BLOCKS вызывают stop/continue', async () => {
    const target = createControllableWorker(2);
    const scenario = {
      scenarioId: 31,
      scenarioName: 'enable-disable',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.DISABLE_BLOCKS,
              disableBlocks: { blockIds: [2] },
            },
          ],
        },
        {
          actions: [
            {
              actionType: EScenarioActionType.ENABLE_BLOCKS,
              enableBlocks: { blockIds: [2] },
            },
          ],
        },
      ],
    };

    const { scenariosTool } = createScenarioHarness({
      scenarios: [scenario],
      edges: {},
      workers: [target],
      workerEvents: [WORKER_OUT],
    });

    const result = await scenariosTool.start(31);
    expect(result.passed).toBe(true);
    expect(target.stop).toHaveBeenCalled();
    expect(target.continue).toHaveBeenCalled();
  });

  test('IT-32: структура IScenarioRunResult', async () => {
    const producer = createFakeQueueWorker({ blockId: 1, typeRequestData: EDataTypes.NUMBER });
    const receiver = createFakeQueueWorker({ blockId: 2, typeRequestData: EDataTypes.NUMBER });
    const scenario = {
      scenarioId: 32,
      scenarioName: 'result-shape',
      runOnAppStart: false,
      userCanInitiate: true,
      steps: [
        {
          actions: [
            {
              actionType: EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
              simulateDataFromBlock: { blockId: 1, payload: numberPayload(25) },
            },
            {
              actionType: EScenarioActionType.EXPECT,
              expect: expectNumberEq(2, 25),
            },
          ],
        },
      ],
    };

    const { scenariosTool } = createScenarioHarness({
      scenarios: [scenario],
      edges: { 1: [2] },
      workers: [producer, receiver],
      workerEvents: [WORKER_OUT],
    });

    const result = await scenariosTool.start(32);
    expect(result.scenarioId).toBe(32);
    expect(typeof result.passed).toBe('boolean');
    expect(typeof result.startedAt).toBe('number');
    expect(typeof result.finishedAt).toBe('number');
    expect(result.finishedAt).toBeGreaterThanOrEqual(result.startedAt);
    expect(Array.isArray(result.steps)).toBe(true);
    expect(result.steps[0].actions.length).toBeGreaterThan(0);
    expect(typeof result.steps[0].actions[0].passed).toBe('boolean');
  });
});