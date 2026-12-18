const { requireElectron } = require('../helpers/paths');

const { EventEmitterTool } = requireElectron('tools/event-emitter/worker-event-emitter.tool');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');

describe('EventEmitterTool — события функциональных блоков', () => {
  test('emitWorkerEvent вызывает всех подписчиков', async () => {
    const emitter = new EventEmitterTool();
    const first = jest.fn().mockResolvedValue(undefined);
    const second = jest.fn().mockResolvedValue(undefined);
    const payload = {
      blockId: 1,
      blockName: 'src',
      timestamp: new Date(),
      data: new NumberClass(10),
    };

    emitter.createWorkerEvent('out');
    emitter.onWorkerEvent('out', first);
    emitter.onWorkerEvent('out', second);
    await emitter.emitWorkerEvent('out', payload);

    expect(first).toHaveBeenCalledWith(payload);
    expect(second).toHaveBeenCalledWith(payload);
  });

  test('setOutputMock подменяет data в исходящем событии', async () => {
    const emitter = new EventEmitterTool();
    const handler = jest.fn().mockResolvedValue(undefined);
    const original = new NumberClass(1);
    const mock = new NumberClass(99);
    const payload = {
      blockId: 5,
      blockName: 'block',
      timestamp: new Date(),
      data: original,
    };

    emitter.createWorkerEvent('out');
    emitter.onWorkerEvent('out', handler);
    emitter.setOutputMock(5, mock);
    await emitter.emitWorkerEvent('out', payload);

    expect(handler.mock.calls[0][0].data.getNativeValue()).toBe(99);
    emitter.clearOutputMock(5);
    await emitter.emitWorkerEvent('out', payload);
    expect(handler.mock.calls[1][0].data.getNativeValue()).toBe(1);
  });

  test('emitWorkerErrorEvent доставляет ошибку подписчику', async () => {
    const emitter = new EventEmitterTool();
    const onError = jest.fn().mockResolvedValue(undefined);
    const info = { blockId: 2, message: 'fail', code: 1 };

    emitter.createWorkerErrorEvent('err');
    emitter.onWorkerErrorEvent('err', onError);
    await emitter.emitWorkerErrorEvent('err', info);

    expect(onError).toHaveBeenCalledWith(info);
  });
});