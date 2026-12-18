const { requireElectron } = require('../helpers/paths');
const { QueueList } = requireElectron('classes/tools/queue-list/queue-list.class');

describe('QueueList — очередь сообщений', () => {
  test('извлечение элементов в порядке FIFO', () => {
    const queue = new QueueList();

    queue.push(10);
    queue.push(20);
    queue.push(30);

    expect(queue.pop()).toBe(10);
    expect(queue.pop()).toBe(20);
    expect(queue.pop()).toBe(30);
    expect(queue.pop()).toBeNull();
  });

  test('извлечение из пустой очереди', () => {
    const queue = new QueueList();

    expect(queue.pop()).toBeNull();
  });

  test('повторное использование опустошённой очереди', () => {
    const queue = new QueueList();

    queue.push(10);
    expect(queue.pop()).toBe(10);

    queue.push(20);
    queue.push(30);

    expect(queue.pop()).toBe(20);
    expect(queue.pop()).toBe(30);
    expect(queue.pop()).toBeNull();
  });

  test('чередование добавления и извлечения', () => {
    const queue = new QueueList();

    queue.push('A');
    queue.push('B');

    expect(queue.pop()).toBe('A');

    queue.push('C');

    expect(queue.pop()).toBe('B');
    expect(queue.pop()).toBe('C');
    expect(queue.pop()).toBeNull();
  });

  test('хранение объектов пакетов данных', () => {
    const queue = new QueueList();
    const packet = { dataType: 1, value: 25.5 };

    queue.push(packet);

    expect(queue.pop()).toBe(packet);
  });

  test('после нескольких push подряд извлекаются все элементы без потери', () => {
    const queue = new QueueList();

    queue.push(1);
    queue.push(2);
    queue.push(3);

    const results = [queue.pop(), queue.pop(), queue.pop()];

    expect(results).toEqual([1, 2, 3]);
    expect(queue.pop()).toBeNull();
  });
});