const express = require("express");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PREDICT_PORT) || 4992;
const IMAGES_DIR = path.join(__dirname, "test-images");
const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".bmp",
]);

const app = express();

app.use((req, res, next) => {
  const startedAt = Date.now();
  const chunks = [];
  const originalWrite = res.write.bind(res);
  const originalEnd = res.end.bind(res);

  res.write = (chunk, encoding, callback) => {
    if (chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
    }
    return originalWrite(chunk, encoding, callback);
  };
  res.end = (chunk, encoding, callback) => {
    if (chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
    }
    const durationMs = Date.now() - startedAt;
    const responsePreview = Buffer.concat(chunks)
      .subarray(0, 300)
      .toString("utf8");
    console.log(
      `[res] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`,
    );
    if (responsePreview) {
      console.log(`[res body preview] ${responsePreview}`);
    }
    return originalEnd(chunk, encoding, callback);
  };

  console.log(`\n[req] ${req.method} ${req.originalUrl}`);
  console.log(`[req headers] ${JSON.stringify(req.headers, null, 2)}`);
  next();
});

app.use(
  express.text({
    type: ["application/json", "text/json", "text/*", "*/*"],
    limit: "2mb",
  }),
);
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  if (typeof req.body === "string") {
    const raw = req.body;
    const parsed = tryParseLooseJson(raw);
    if (parsed !== undefined) {
      req.rawBody = raw;
      req.body = parsed;
      console.log(`[req body raw] ${raw}`);
      console.log(`[req body parsed] ${stringifyBody(parsed)}`);
    } else if (raw.trim()) {
      console.log(`[req body raw/unparsed] ${raw}`);
    } else {
      req.body = {};
      console.log("[req body] <empty>");
    }
  } else if (req.body !== undefined && req.body !== "") {
    console.log(`[req body] ${stringifyBody(req.body)}`);
  } else {
    req.body = {};
    console.log("[req body] <empty>");
  }
  next();
});

/** Accepts strict JSON and JS-like objects with unquoted keys: `{ temp: 1 }`. */
function tryParseLooseJson(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    try {
      const withQuotedKeys = trimmed.replace(
        /([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g,
        '$1"$2":',
      );
      return JSON.parse(withQuotedKeys);
    } catch {
      return undefined;
    }
  }
}

function stringifyBody(body) {
  if (body == null) {
    return "<null>";
  }
  if (typeof body === "string") {
    return body;
  }
  try {
    return JSON.stringify(body);
  } catch {
    return String(body);
  }
}

function listImages() {
  if (!fs.existsSync(IMAGES_DIR)) {
    return [];
  }
  return fs
    .readdirSync(IMAGES_DIR)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .map((name) => path.join(IMAGES_DIR, name));
}

function contentTypeFor(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".bmp":
      return "image/bmp";
    default:
      return "application/octet-stream";
  }
}

function resolveTemp(req) {
  if (
    req.body != null &&
    typeof req.body === "object" &&
    !Array.isArray(req.body) &&
    Object.prototype.hasOwnProperty.call(req.body, "temp")
  ) {
    return { source: "body", payload: req.body, temp: Number(req.body.temp) };
  }

  if (typeof req.body === "string" && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      if (
        parsed != null &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        Object.prototype.hasOwnProperty.call(parsed, "temp")
      ) {
        return {
          source: "body-text",
          payload: parsed,
          temp: Number(parsed.temp),
        };
      }
    } catch {
      // fall through to query
    }
  }

  if (Object.prototype.hasOwnProperty.call(req.query, "temp")) {
    return {
      source: "query",
      payload: { ...req.query },
      temp: Number(req.query.temp),
    };
  }

  return null;
}

function handlePredictTemperature(req, res) {
  const resolved = resolveTemp(req);
  if (!resolved) {
    console.log('[predict] missing "temp" in body/query');
    res.status(400).json({
      error:
        'Missing field "temp" (send JSON body {"temp": <number>} or ?temp=)',
    });
    return;
  }
  if (!Number.isFinite(resolved.temp)) {
    console.log(
      `[predict] invalid temp from ${resolved.source}:`,
      resolved.payload,
    );
    res.status(400).json({ error: 'Field "temp" must be a number' });
    return;
  }

  const response = { ...resolved.payload, temp: resolved.temp + 4 };
  console.log(
    `[predict] ${resolved.source} temp=${resolved.temp} -> ${response.temp}`,
  );
  res.status(200).json(response);
}

function sendMultipartFile(res, filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);
  const boundary = `----PredictBoundary${Date.now()}${Math.random()
    .toString(16)
    .slice(2)}`;
  const header =
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
    `Content-Type: ${contentTypeFor(filePath)}\r\n\r\n`;
  const footer = `\r\n--${boundary}--\r\n`;
  const body = Buffer.concat([
    Buffer.from(header, "utf8"),
    fileBuffer,
    Buffer.from(footer, "utf8"),
  ]);

  console.log(
    `[predict-image] multipart file=${fileName} bytes=${fileBuffer.length}`,
  );
  res.status(200);
  res.set({
    "Content-Type": `multipart/form-data; boundary=${boundary}`,
    "Content-Length": String(body.length),
  });
  res.end(body);
}

app.get("/predict/temperature", handlePredictTemperature);

app.post("/predict/temperature", (_req, res) => {
  const images = listImages();
  if (images.length === 0) {
    console.log(`[predict-image] no images in ${IMAGES_DIR}`);
    res.status(404).json({ error: `No images found in ${IMAGES_DIR}` });
    return;
  }
  sendMultipartFile(
    res,
    images[Math.floor(Math.random() * images.length)],
  );
});

app.use((req, res) => {
  console.log(`[404] ${req.method} ${req.originalUrl}`);
  res.status(404).json({ error: "Not found" });
});

app.use((error, _req, res, _next) => {
  console.error("[error]", error);
  res.status(500).json({
    error: error instanceof Error ? error.message : "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(
    `Predict temperature server (Express) on http://localhost:${PORT}`,
  );
  console.log(`GET  /predict/temperature  JSON {temp}/?temp= -> temp+4`);
  console.log(
    `POST /predict/temperature  -> random FormData file from test/test-images`,
  );
});
