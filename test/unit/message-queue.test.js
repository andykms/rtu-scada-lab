const { requireElectron } = require('../helpers/paths');
const { createFakeQueueWorker } = require('../helpers/fake-worker');
const { waitForCondition } = require('../helpers/wait');

const { MessageQueueTool } = requireElectron('tools/message-queue/message-queue.tool');
const { StatusEventEmitter } = requireElectron('tools/event-emitter/status-event-emitter.tool');
const { DebugEventEmitter } = requireElectron('tools/event-emitter/debug-event-emitter.tool');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { StringClass } = requireElectron('classes/data-types/string/string.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');
const { EWorkerBlockType } = requireElectron('types/workers/worker-block-types.type');

const MQ_ERROR = 'mq-error';
const MQ_SEND = 'mq-send';
const MQ_GIVE = 'mq-give';

function inputPacket(value) {
  return {
    initiatorId: 1,
    data: new NumberClass(value),
  };
}

describe('MessageQueueTool — доставка сообщений', () => {
  test('READY: пакет сразу передаётся в worker.input', async () => {
    const worker = createFakeQueueWorker({
      blockId: 10,
      status: EWorkerStatus.READY,
      typeRequestData: EDataTypes.NUMBER,
    });
    const statusEmitter = new StatusEventEmitter();
    const debugEmitter = new DebugEventEmitter();
    const mq = new MessageQueueTool(
      statusEmitter,
      debugEmitter,
      [worker],
      MQ_ERROR,
      MQ_SEND,
      MQ_GIVE,
    );

    await mq.addMessage(10, inputPacket(7));

    expect(worker.input).toHaveBeenCalledTimes(1);
    expect(worker.input.mock.calls[0][0].data.getNativeValue()).toBe(7);
  });

  test('занятый блок буферизует пакеты до READY (FIFO)', async () => {
    const worker = createFakeQueueWorker({
      blockId: 20,
      status: EWorkerStatus.PROCESSES,
      typeRequestData: EDataTypes.NUMBER,
    });
    const statusEmitter = new StatusEventEmitter();
    const debugEmitter = new DebugEventEmitter();
    const mq = new MessageQueueTool(
      statusEmitter,
      debugEmitter,
      [worker],
      MQ_ERROR,
      MQ_SEND,
      MQ_GIVE,
    );

    await mq.addMessage(20, inputPacket(1));
    await mq.addMessage(20, inputPacket(2));
    expect(worker.input).not.toHaveBeenCalled();

    const eventName = statusEmitter.eventNameByBlockConfig(worker.blockConfig);
    await statusEmitter.emit(eventName, {
      status: EWorkerStatus.READY,
      blockConfig: worker.blockConfig,
    });
    await waitForCondition(() => worker.input.mock.calls.length >= 1);

    expect(worker.input.mock.calls[0][0].data.getNativeValue()).toBe(1);

    await statusEmitter.emit(eventName, {
      status: EWorkerStatus.READY,
      blockConfig: worker.blockConfig,
    });
    await waitForCondition(() => worker.input.mock.calls.length >= 2);
    expect(worker.input.mock.calls[1][0].data.getNativeValue()).toBe(2);
  });

  test('несовместимый тип: input не вызывается, debug фиксирует ошибку', async () => {
    const worker = createFakeQueueWorker({
      blockId: 30,
      status: EWorkerStatus.READY,
      blockType: EWorkerBlockType.CONVERTER,
      typeRequestData: EDataTypes.NUMBER,
    });
    const statusEmitter = new StatusEventEmitter();
    const debugEmitter = new DebugEventEmitter();
    const onError = jest.fn();
    const mq = new MessageQueueTool(
      statusEmitter,
      debugEmitter,
      [worker],
      MQ_ERROR,
      MQ_SEND,
      MQ_GIVE,
    );
    debugEmitter.on(MQ_ERROR, onError);

    await mq.addMessage(30, {
      initiatorId: 1,
      data: new StringClass('text'),
    });

    expect(worker.input).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });
});