/**
 * @param {() => boolean} fn
 * @param {{ timeoutMs?: number, intervalMs?: number, message?: string }} [options]
 * @returns {Promise<void>}
 */
async function waitForCondition(
  fn,
  { timeoutMs = 5000, intervalMs = 25, message = 'Условие не выполнено за отведённое время' } = {},
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fn()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(message);
}

/**
 * @param {{ on: (event: string, cb: (...args: unknown[]) => void) => void }} emitter
 * @param {string} eventName
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<unknown>}
 */
function waitForEvent(emitter, eventName, { timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Событие «${eventName}» не получено за ${timeoutMs} мс`));
    }, timeoutMs);
    const handler = (payload) => {
      clearTimeout(timer);
      resolve(payload);
    };
    emitter.on(eventName, handler);
  });
}

module.exports = {
  waitForCondition,
  waitForEvent,
};