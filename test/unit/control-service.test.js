const { requireElectron } = require('../helpers/paths');
const { waitForCondition } = require('../helpers/wait');
const { emptyControlFilters } = require('../helpers/control-filters');

const { ControlTool } = requireElectron('tools/control/control.tool');
const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { ControlEventEmitter } = requireElectron('tools/event-emitter/control-event-emitter.tool');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EControlChannel } = requireElectron('types/services/control/control-channel.type');
const { EControlActionType } = requireElectron('types/services/control/control-action-type.type');
const { EControlActionWhen } = requireElectron('types/services/control/control-action-when.type');

const WORKER_EVENT = 'worker-output';
const EMERGENCY = 'control-emergency';
const WARNING = 'control-warning';

function outputPayload(value) {
  return {
    blockId: 1,
    blockName: 'source',
    timestamp: new Date(),
    data: new NumberClass(value),
  };
}

function watchWithAction(when, actionType, message) {
  return {
    blockId: 1,
    channel: EControlChannel.OUTPUT,
    dataType: EDataTypes.NUMBER,
    filters: {
      ...emptyControlFilters(),
      numberConfig: {
        moreOrEqualThan: 15,
        lessOrEqualThan: 35,
        moreThan: null,
        lessThan: null,
        equal: null,
      },
    },
    rules: [
      {
        when,
        actions: [{ type: actionType, sendToBlock: null, stopBlockIds: null, message }],
      },
    ],
  };
}

describe('ControlTool — сервис контроля', () => {
  let orchestrator;
  let workerEventEmitter;
  let controlEventEmitter;
  let warningHandler;
  let emergencyHandler;

  beforeEach(() => {
    orchestrator = {
      sendData: jest.fn().mockResolvedValue(undefined),
      forcedSendData: jest.fn().mockResolvedValue(undefined),
    };
    workerEventEmitter = new EventEmitterTool();
    controlEventEmitter = new ControlEventEmitter();
    warningHandler = jest.fn();
    emergencyHandler = jest.fn();
    workerEventEmitter.createWorkerEvent(WORKER_EVENT);
  });

  function createControl(config) {
    const tool = new ControlTool(
      config,
      orchestrator,
      workerEventEmitter,
      [WORKER_EVENT],
      controlEventEmitter,
      EMERGENCY,
      WARNING,
    );
    controlEventEmitter.on(WARNING, warningHandler);
    controlEventEmitter.on(EMERGENCY, emergencyHandler);
    return tool;
  }

  test('допустимое значение передаётся оркестратору', async () => {
    createControl({ watches: [] });

    await workerEventEmitter.emitWorkerEvent(WORKER_EVENT, outputPayload(25));

    expect(orchestrator.sendData).toHaveBeenCalledTimes(1);
    expect(orchestrator.sendData.mock.calls[0][0].data.getNativeValue()).toBe(
      25,
    );
  });

  test('WARNING при несоответствии диапазону', async () => {
    const config = {
      watches: [
        watchWithAction(EControlActionWhen.MISMATCH, EControlActionType.WARNING, 'Вне диапазона'),
      ],
    };
    createControl(config);

    await workerEventEmitter.emitWorkerEvent(WORKER_EVENT, outputPayload(40));

    await waitForCondition(() => warningHandler.mock.calls.length > 0);
    expect(warningHandler).toHaveBeenCalled();
    expect(orchestrator.sendData).toHaveBeenCalled();
  });

  test('EXTREME_MESSAGE останавливает передачу оркестратору', async () => {
    const config = {
      watches: [
        watchWithAction(
          EControlActionWhen.MISMATCH,
          EControlActionType.EXTREME_MESSAGE,
          'Авария',
        ),
      ],
    };
    createControl(config);

    await workerEventEmitter.emitWorkerEvent(WORKER_EVENT, outputPayload(50));

    await waitForCondition(() => emergencyHandler.mock.calls.length > 0);
    expect(emergencyHandler).toHaveBeenCalled();
    expect(orchestrator.sendData).not.toHaveBeenCalled();
  });
});