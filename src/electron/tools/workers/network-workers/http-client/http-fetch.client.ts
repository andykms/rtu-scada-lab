import http from "http";
import https from "https";
import { URL } from "url";

import { IHttpBuiltRequest, THttpRequestBody } from "./http-request.builder";

export class HttpFetchClient {
  async send(
    request: IHttpBuiltRequest,
    signal?: AbortSignal,
  ): Promise<Response> {
    if (this.shouldUseNodeHttp(request)) {
      return this.sendWithNodeHttp(request, signal);
    }
    return fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal,
    });
  }

  private shouldUseNodeHttp(request: IHttpBuiltRequest): boolean {
    const method = request.method.toUpperCase();
    return (
      request.body != null &&
      (method === "GET" || method === "HEAD")
    );
  }

  private async sendWithNodeHttp(
    request: IHttpBuiltRequest,
    signal?: AbortSignal,
  ): Promise<Response> {
    const url = new URL(request.url);
    const transport = url.protocol === "https:" ? https : http;
    const bodyBuffer = await this.bodyToBuffer(request.body);

    const headers: Record<string, string> = { ...request.headers };
    if (bodyBuffer.length > 0 && !this.hasHeader(headers, "content-length")) {
      headers["Content-Length"] = String(bodyBuffer.length);
    }
    if (bodyBuffer.length > 0 && !this.hasHeader(headers, "content-type")) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }

    return new Promise<Response>((resolve, reject) => {
      const req = transport.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port || (url.protocol === "https:" ? 443 : 80),
          path: `${url.pathname}${url.search}`,
          method: request.method,
          headers,
        },
        (incoming) => {
          const chunks: Buffer[] = [];
          incoming.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
          incoming.on("end", () => {
            const responseHeaders = new Headers();
            for (const [key, value] of Object.entries(incoming.headers)) {
              if (value == null) {
                continue;
              }
              if (Array.isArray(value)) {
                for (const item of value) {
                  responseHeaders.append(key, item);
                }
              } else {
                responseHeaders.set(key, value);
              }
            }
            resolve(
              new Response(Buffer.concat(chunks), {
                status: incoming.statusCode ?? 0,
                statusText: incoming.statusMessage,
                headers: responseHeaders,
              }),
            );
          });
          incoming.on("error", reject);
        },
      );

      const onAbort = () => {
        req.destroy(new Error("Aborted"));
      };
      if (signal) {
        if (signal.aborted) {
          onAbort();
          reject(new DOMException("Aborted", "AbortError"));
          return;
        }
        signal.addEventListener("abort", onAbort, { once: true });
      }

      req.on("error", (error) => {
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
        reject(error);
      });
      req.on("close", () => {
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
      });

      if (bodyBuffer.length > 0) {
        req.write(bodyBuffer);
      }
      req.end();
    });
  }

  private hasHeader(headers: Record<string, string>, name: string): boolean {
    const lower = name.toLowerCase();
    return Object.keys(headers).some((key) => key.toLowerCase() === lower);
  }

  private async bodyToBuffer(
    body: THttpRequestBody | undefined,
  ): Promise<Buffer> {
    if (body == null) {
      return Buffer.alloc(0);
    }
    if (typeof body === "string") {
      return Buffer.from(body);
    }
    if (body instanceof Uint8Array) {
      return Buffer.from(body);
    }
    if (typeof Blob !== "undefined" && body instanceof Blob) {
      return Buffer.from(await body.arrayBuffer());
    }
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      const response = new Response(body);
      return Buffer.from(await response.arrayBuffer());
    }
    return Buffer.from(String(body));
  }
}
