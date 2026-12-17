import { IHttpClientBlock } from "../../../../types/blocks/network-blocks/http-client/http-client.type";
import { EHttpClientResponseDataBodyType } from "../../../../types/blocks/network-blocks/http-client/data-types/response/body/http-client.response-data-body-type";
import { EHttpClientResponseDataType } from "../../../../types/blocks/network-blocks/http-client/data-types/response/http-client.response-data-type.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";
import { IBaseDataType } from "../../../../types/data-types/base-data-type.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { HttpDataTypeFactory } from "./http-data-type.factory";

export class HttpResponseExtractor {
  static async extract(
    block: IHttpClientBlock,
    response: Response,
  ): Promise<IBaseDataType<EDataTypes, unknown>> {
    const payload = Buffer.from(await response.arrayBuffer());
    switch (block.responseData.type) {
      case EHttpClientResponseDataType.FROM_HEADERS:
        return this.fromHeader(block, response);
      case EHttpClientResponseDataType.FROM_COOKIE:
        return this.fromCookie(block, response);
      case EHttpClientResponseDataType.FROM_BODY:
        return this.fromBody(block, response, payload);
      default:
        throw new AppError(
          `Неизвестный источник HTTP-ответа`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static fromHeader(
    block: IHttpClientBlock,
    response: Response,
  ): IBaseDataType<EDataTypes, unknown> {
    const headerName = block.responseData.fromHeaders?.headerName;
    if (!headerName) {
      throw new AppError(
        `Не указано имя заголовка HTTP-ответа`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const value = response.headers.get(headerName) ?? "";
    return HttpDataTypeFactory.create(
      block.responseData.fromHeaders?.typeRequestData ?? EDataTypes.STRING,
      value,
    );
  }

  private static fromCookie(
    block: IHttpClientBlock,
    response: Response,
  ): IBaseDataType<EDataTypes, unknown> {
    const cookieName = block.responseData.fromCookies?.cookieFieldName;
    if (!cookieName) {
      throw new AppError(
        `Не указано имя cookie HTTP-ответа`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const cookies = this.readSetCookies(response);
    const found = cookies.find((cookie) => cookie.startsWith(`${cookieName}=`));
    const value = found ? found.slice(cookieName.length + 1).split(";")[0] : "";
    return HttpDataTypeFactory.create(
      block.responseData.fromCookies?.typeRequestData ?? EDataTypes.STRING,
      value,
    );
  }

  private static fromBody(
    block: IHttpClientBlock,
    response: Response,
    payload: Buffer,
  ): IBaseDataType<EDataTypes, unknown> {
    const body = block.responseData.fromBody;
    if (!body) {
      throw new AppError(
        `Не настроено извлечение тела HTTP-ответа`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    if (body.type === EHttpClientResponseDataBodyType.FORM_DATA) {
      const key = body.formData?.formDataKey;
      if (!key) {
        throw new AppError(
          `Не указан ключ form-data HTTP-ответа`,
          EAppErrorCodes.NotFullConfigurations,
        );
      }
      const field = this.readFormField(response, payload, key);
      return HttpDataTypeFactory.create(
        body.formData?.typeRequestData ?? EDataTypes.STRING,
        field,
      );
    }
    return HttpDataTypeFactory.create(
      body.nonFormData?.typeRequestData ?? EDataTypes.STRING,
      payload,
    );
  }

  private static readSetCookies(response: Response): string[] {
    const getter = (
      response.headers as Headers & { getSetCookie?: () => string[] }
    ).getSetCookie;
    if (typeof getter === "function") {
      return getter.call(response.headers);
    }
    const raw = response.headers.get("set-cookie");
    return raw ? [raw] : [];
  }

  private static readFormField(
    response: Response,
    payload: Buffer,
    key: string,
  ): Buffer | string {
    const contentType = response.headers.get("content-type") ?? "";
    const text = payload.toString();
    if (contentType.includes("application/x-www-form-urlencoded")) {
      return new URLSearchParams(text).get(key) ?? "";
    }
    if (contentType.includes("application/json")) {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        if (!Object.prototype.hasOwnProperty.call(parsed, key)) {
          throw new AppError(
            `В JSON-ответе нет поля ${key}`,
            EAppErrorCodes.DataTypesNotCompatible,
          );
        }
        const value = (parsed as Record<string, unknown>)[key];
        if (typeof value === "string") {
          return value;
        }
        if (Buffer.isBuffer(value)) {
          return value;
        }
        return Buffer.from(JSON.stringify(value ?? null));
      }
    }
    if (contentType.includes("multipart/form-data")) {
      return this.readMultipartField(payload, contentType, key);
    }
    throw new AppError(
      `Не удалось извлечь form-data поле ${key}`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }

  private static readMultipartField(
    payload: Buffer,
    contentType: string,
    key: string,
  ): Buffer {
    const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
    const boundary = (boundaryMatch?.[1] ?? boundaryMatch?.[2] ?? "").trim();
    if (!boundary) {
      throw new AppError(
        `В multipart-ответе нет boundary`,
        EAppErrorCodes.DataTypesNotCompatible,
      );
    }
    const parts = payload.toString("latin1").split(`--${boundary}`);
    for (const part of parts) {
      if (part === "" || part === "--" || part === "--\r\n") {
        continue;
      }
      const separator = part.indexOf("\r\n\r\n");
      if (separator < 0) {
        continue;
      }
      const rawHeaders = part.slice(0, separator);
      if (!new RegExp(`name="${key}"`, "i").test(rawHeaders)) {
        continue;
      }
      let body = part.slice(separator + 4);
      if (body.endsWith("\r\n")) {
        body = body.slice(0, -2);
      }
      if (body.endsWith("--")) {
        body = body.slice(0, -2);
      }
      if (body.endsWith("\r\n")) {
        body = body.slice(0, -2);
      }
      const buffer = Buffer.from(body, "latin1");
      if (buffer.byteLength === 0) {
        throw new AppError(
          `Поле ${key} в multipart-ответе пустое`,
          EAppErrorCodes.DataTypesNotCompatible,
        );
      }
      return buffer;
    }
    throw new AppError(
      `Поле ${key} не найдено в multipart-ответе`,
      EAppErrorCodes.DataTypesNotCompatible,
    );
  }
}
