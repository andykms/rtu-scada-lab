const { requireElectron } = require('../helpers/paths');

const { OrchestratorTool } = requireElectron('tools/orchestrator/orchestrator.tool');
const { DebugEventEmitter } = requireElectron('tools/event-emitter/debug-event-emitter.tool');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { FORCED_SEND_BLOCK_ID } = requireElectron(
  'consts/tools/orchestrator/orchestrator.const',
);

describe('OrchestratorTool — маршрутизация', () => {
  const edges = { 1: [2, 3], 2: [4], 3: [], 4: [] };
  const ERROR = 'orch-error';
  const SEND = 'orch-send';
  const GIVE = 'orch-give';

  test('sendData из блока 1 ставит сообщения в очередь для 2 и 3', async () => {
    const messageQueue = { addMessage: jest.fn().mockResolvedValue(undefined) };
    const debug = new DebugEventEmitter();
    const orchestrator = new OrchestratorTool(
      edges,
      messageQueue,
      debug,
      ERROR,
      SEND,
      GIVE,
    );
    const output = {
      blockId: 1,
      blockName: 'src',
      timestamp: new Date(),
      data: new NumberClass(42),
    };

    await orchestrator.sendData(output);

    expect(messageQueue.addMessage).toHaveBeenCalledTimes(2);
    expect(messageQueue.addMessage).toHaveBeenCalledWith(2, {
      data: output.data,
      initiatorId: 1,
    });
    expect(messageQueue.addMessage).toHaveBeenCalledWith(3, {
      data: output.data,
      initiatorId: 1,
    });
    expect(messageQueue.addMessage).not.toHaveBeenCalledWith(
      4,
      expect.anything(),
    );
  });

  test('forcedSendData использует инициатор FORCED_SEND_BLOCK_ID', async () => {
    const messageQueue = { addMessage: jest.fn().mockResolvedValue(undefined) };
    const debug = new DebugEventEmitter();
    const orchestrator = new OrchestratorTool(
      edges,
      messageQueue,
      debug,
      ERROR,
      SEND,
      GIVE,
    );
    const output = {
      blockId: 99,
      blockName: 'x',
      timestamp: new Date(),
      data: new NumberClass(1),
    };

    await orchestrator.forcedSendData(4, output);

    expect(messageQueue.addMessage).toHaveBeenCalledWith(4, {
      data: output.data,
      initiatorId: FORCED_SEND_BLOCK_ID,
    });
  });
});