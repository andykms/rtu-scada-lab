const http = require('http');
const express = require('express');

/**
 * Локальный HTTP-сервер с POST /predict (имитация сервиса прогнозирования).
 * @param {{
 *   predictJson?: Record<string, unknown>,
 *   predictStatus?: number,
 *   predictBody?: string,
 *   delayMs?: number,
 * }} [options]
 */
function createPredictHttpServer(options = {}) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.text({ type: ['text/*', 'application/*', '*/*'], limit: '2mb' }));

  const state = {
    predictJson: options.predictJson ?? {
      probability_failure: 15.5,
      remaining_working_hours: 120,
    },
    predictStatus: options.predictStatus ?? 200,
    predictBody: options.predictBody ?? null,
    delayMs: options.delayMs ?? 0,
  };

  /** @type {{ method: string, path: string, headers: Record<string, string | string[] | undefined>, body: unknown } | null} */
  let lastRequest = null;

  app.post('/predict', async (req, res) => {
    lastRequest = {
      method: req.method,
      path: req.path,
      headers: { ...req.headers },
      body: req.body,
    };
    if (state.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, state.delayMs));
    }
    if (state.predictStatus >= 400) {
      res.status(state.predictStatus);
      if (state.predictBody != null) {
        res.send(state.predictBody);
      } else {
        res.json({ error: 'HTTP error' });
      }
      return;
    }
    if (state.predictBody != null) {
      res.status(200).send(state.predictBody);
      return;
    }
    res.json(state.predictJson);
  });

  const server = http.createServer(app);
  const ready = new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  let closed = false;

  return {
    app,
    server,
    ready,
    get port() {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        throw new Error('HTTP-сервер не слушает порт');
      }
      return addr.port;
    },
    get lastRequest() {
      return lastRequest;
    },
    configure(patch) {
      Object.assign(state, patch);
    },
    resetLastRequest() {
      lastRequest = null;
    },
    async close() {
      if (closed) {
        return;
      }
      closed = true;
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

module.exports = {
  createPredictHttpServer,
};