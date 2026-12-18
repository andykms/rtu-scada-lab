const net = require('net');

/**
 * Локальный TCP-сервер на 127.0.0.1 с динамическим портом.
 * @returns {{
 *   server: import('net').Server,
 *   port: number,
 *   sockets: Set<import('net').Socket>,
 *   ready: Promise<void>,
 *   onData: (cb: (buf: Buffer, socket: import('net').Socket) => void) => void,
 *   send: (buf: Buffer | string, socket?: import('net').Socket) => void,
 *   close: () => Promise<void>,
 * }}
 */
function createLocalTcpServer() {
  /** @type {((buf: Buffer, socket: import('net').Socket) => void) | null} */
  let dataListener = null;
  const sockets = new Set();

  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (dataListener) {
        dataListener(buf, socket);
      }
    });
    const remove = () => sockets.delete(socket);
    socket.on('close', remove);
    socket.on('error', remove);
  });

  const ready = new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  let closed = false;

  return {
    server,
    get port() {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        throw new Error('TCP-сервер не слушает порт');
      }
      return addr.port;
    },
    sockets,
    ready,
    onData(cb) {
      dataListener = cb;
    },
    send(buf, socket) {
      const payload = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
      const target = socket ?? [...sockets].find((s) => !s.destroyed);
      if (target && !target.destroyed) {
        target.write(payload);
      }
    },
    async close() {
      if (closed) {
        return;
      }
      closed = true;
      for (const socket of sockets) {
        socket.destroy();
      }
      sockets.clear();
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

module.exports = {
  createLocalTcpServer,
};