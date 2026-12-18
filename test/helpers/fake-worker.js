const { requireElectron } = require('./paths');

const { EWorkerStatus } = requireElectron('types/workers/worker-statuses.type');
const { EWorkerBlockType } = requireElectron('types/workers/worker-block-types.type');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');

/**
 * Упрощённый IQueueWorker для MessageQueueTool / сценариев.
 * @param {{
 *   blockId: number,
 *   status?: import('../../dist/electron/types/workers/worker-statuses.type').EWorkerStatus,
 *   blockType?: import('../../dist/electron/types/workers/worker-block-types.type').EWorkerBlockType,
 *   typeRequestData?: number,
 *   inputFn?: (data: unknown) => Promise<void> | void,
 * }} options
 */
function createFakeQueueWorker({
  blockId,
  status = EWorkerStatus.READY,
  blockType = EWorkerBlockType.CONVERTER,
  typeRequestData = EDataTypes.NUMBER,
  inputFn,
}) {
  const blockConfig = {
    blockId,
    blockName: `test-block-${blockId}`,
    ...(blockType === EWorkerBlockType.CONVERTER
      ? { inputDataType: typeRequestData }
      : {}),
    ...(blockType === EWorkerBlockType.INDICATORS
      ? { typeRequestData }
      : {}),
  };

  const worker = {
    blockConfig,
    status,
    blockType,
    typeRequestData,
    input: jest.fn(async (data) => {
      if (inputFn) {
        await inputFn(data);
      }
    }),
    stop: jest.fn(),
    output: jest.fn(),
    start: jest.fn(),
  };

  return worker;
}

module.exports = {
  createFakeQueueWorker,
};