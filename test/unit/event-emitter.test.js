const { requireElectron } = require('../helpers/paths');
const { BaseEventEmmiterTool } = requireElectron('tools/event-emitter/base-event-emitter.tool');

describe('BaseEventEmmiterTool — базовый брокер событий', () => {
  test('данные передаются всем подписчикам события', () => {
    const emitter = new BaseEventEmmiterTool();
    const firstHandler = jest.fn();
    const secondHandler = jest.fn();
    const payload = { temperature: 25.5 };

    emitter.createEvent('measurement');
    emitter.on('measurement', firstHandler);
    emitter.on('measurement', secondHandler);
    emitter.emit('measurement', payload);

    expect(firstHandler).toHaveBeenCalledTimes(1);
    expect(secondHandler).toHaveBeenCalledTimes(1);
    expect(firstHandler).toHaveBeenCalledWith(payload);
    expect(secondHandler).toHaveBeenCalledWith(payload);
  });

  test('события независимы друг от друга', () => {
    const emitter = new BaseEventEmmiterTool();
    const onA = jest.fn();
    const onB = jest.fn();

    emitter.on('eventA', onA);
    emitter.on('eventB', onB);
    emitter.emit('eventA', { id: 1 });

    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).not.toHaveBeenCalled();
  });

  test('после deleteEvent обработчик не вызывается', () => {
    const emitter = new BaseEventEmmiterTool();
    const handler = jest.fn();

    emitter.createEvent('temp');
    emitter.on('temp', handler);
    emitter.deleteEvent('temp');
    emitter.emit('temp', { v: 1 });

    expect(handler).not.toHaveBeenCalled();
  });
});