import { IHttpClientBlock } from "../../../../types/blocks/network-blocks/http-client/http-client.type";
import { IHttpClientRequestDataBodyTypes } from "../../../../types/blocks/network-blocks/http-client/data-types/request/body/http-client.request-data-body-type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import { IInputWorkerData } from "../../../../types/workers/input-data-worker.type";
import { HttpPayloadResolver } from "./http-payload.resolver";

export type THttpRequestBody = string | FormData | Uint8Array | Blob;

export interface IHttpBuiltRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: THttpRequestBody;
}

export class HttpRequestBuilder {
  static build(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): IHttpBuiltRequest {
    const method = block.httpMethod.toUpperCase();
    const headers = this.buildHeaders(block, incoming);
    const body = this.buildBody(block, incoming, headers);
    return {
      url: block.httpUrlWithoutQueryParams,
      method,
      headers,
      body,
    };
  }

  private static buildHeaders(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): Record<string, string> {
    const headers: Record<string, string> = {};
    for (const header of block.requestData.requestHeaders) {
      const name = header.headerName.trim();
      if (!name) {
        continue;
      }
      if (header.isInsertedFromBlock && !incoming) {
        continue;
      }
      headers[name] = HttpPayloadResolver.asString(
        HttpPayloadResolver.resolve(
          header.headerValue,
          header.isInsertedFromBlock,
          incoming,
        ),
      );
    }
    return headers;
  }

  private static buildBody(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
    headers: Record<string, string>,
  ): THttpRequestBody | undefined {
    const requestBody = block.requestData.requestBody;
    switch (requestBody.type) {
      case IHttpClientRequestDataBodyTypes.JSON: {
        const jsonBody = this.buildJsonBody(block, incoming);
        if (!jsonBody) {
          return undefined;
        }
        if (!this.hasHeader(headers, "content-type")) {
          headers["Content-Type"] = "application/json; charset=utf-8";
        }
        return jsonBody;
      }
      case IHttpClientRequestDataBodyTypes.FORM_DATA:
        return this.buildFormDataBody(block, incoming, headers);
      case IHttpClientRequestDataBodyTypes.OTHERS:
        return this.buildOtherBody(block, incoming);
      default:
        return undefined;
    }
  }

  private static buildJsonBody(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): string {
    const template =
      block.requestData.requestBody.jsonConfiguration?.message ?? "";
    if (incoming && template.includes("$data")) {
      const dataJson = HttpPayloadResolver.asString(
        incoming.data.getNativeValue(),
      );
      return this.normalizeJsonBody(template.replace(/\$data/g, dataJson));
    }
    if (incoming && block.requestData.typeRequestData === EDataTypes.JSON) {
      return HttpPayloadResolver.asString(incoming.data.getNativeValue());
    }
    return this.normalizeJsonBody(template);
  }

  /** Ensures outgoing JSON is parseable (quotes bare keys like `{ temp: 1 }`). */
  private static normalizeJsonBody(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) {
      return raw;
    }
    try {
      return JSON.stringify(JSON.parse(trimmed));
    } catch {
      const withQuotedKeys = trimmed.replace(
        /([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g,
        '$1"$2":',
      );
      try {
        return JSON.stringify(JSON.parse(withQuotedKeys));
      } catch {
        return raw;
      }
    }
  }

  private static buildFormDataBody(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
    headers: Record<string, string>,
  ): FormData {
    const formData = new FormData();
    for (const field of block.requestData.requestBody.formDataConfiguration ?? []) {
      if (!field.formDataKey.trim()) {
        continue;
      }
      if (field.isInsertedFromBlock && !incoming) {
        continue;
      }
      const value = field.isInsertedFromBlock
        ? HttpPayloadResolver.resolve(null, true, incoming)
        : field.value;
      const buffer = HttpPayloadResolver.asBuffer(value);
      formData.append(
        field.formDataKey,
        new Blob([new Uint8Array(buffer)]),
        field.formDataKey,
      );
    }
    this.removeHeader(headers, "content-type");
    return formData;
  }

  private static buildOtherBody(
    block: IHttpClientBlock,
    incoming: IInputWorkerData<EDataTypes> | null,
  ): THttpRequestBody | undefined {
    if (!incoming || block.requestData.typeRequestData === EDataTypes.NOTHING) {
      return undefined;
    }
    if (block.requestData.typeRequestData === EDataTypes.STRING) {
      return HttpPayloadResolver.asString(incoming.data.getNativeValue());
    }
    if (block.requestData.typeRequestData === EDataTypes.NUMBER) {
      return HttpPayloadResolver.asString(incoming.data.getNativeValue());
    }
    if (block.requestData.typeRequestData === EDataTypes.JSON) {
      return HttpPayloadResolver.asString(incoming.data.getNativeValue());
    }
    return new Uint8Array(incoming.data.valueSource);
  }

  private static hasHeader(
    headers: Record<string, string>,
    name: string,
  ): boolean {
    const lower = name.toLowerCase();
    return Object.keys(headers).some((key) => key.toLowerCase() === lower);
  }

  private static removeHeader(
    headers: Record<string, string>,
    name: string,
  ): void {
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === name) {
        delete headers[key];
      }
    }
  }
}
