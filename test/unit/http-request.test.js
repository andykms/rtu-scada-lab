const { requireElectron } = require('../helpers/paths');

const { HttpRequestBuilder } = requireElectron(
  'tools/workers/network-workers/http-client/http-request.builder',
);
const { HttpPayloadResolver } = requireElectron(
  'tools/workers/network-workers/http-client/http-payload.resolver',
);
const { JsonClass } = requireElectron('classes/data-types/JSON/json.class');
const { NumberClass } = requireElectron('classes/data-types/number/number.class');
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const {
  IHttpClientRequestDataBodyTypes,
} = requireElectron('types/blocks/network-blocks/http-client/data-types/request/body/http-client.request-data-body-type');

function minimalHttpBlock(overrides = {}) {
  return {
    blockId: 1,
    blockName: 'http',
    httpMethod: 'post',
    httpUrlWithoutQueryParams: 'http://127.0.0.1/predict',
    requestData: {
      typeRequestData: EDataTypes.JSON,
      requestHeaders: [
        {
          headerName: 'X-Test',
          headerValue: 'static',
          isInsertedFromBlock: false,
        },
        {
          headerName: 'X-From-Block',
          headerValue: 'JSONtemperature',
          isInsertedFromBlock: true,
        },
      ],
      requestBody: {
        type: IHttpClientRequestDataBodyTypes.JSON,
        jsonConfiguration: { message: '{"temp":$data}' },
        formDataConfiguration: null,
        isOtherTypes: false,
      },
    },
    responseData: { type: 1, fromHeaders: null, fromBody: null, fromCookies: null },
    ...overrides,
  };
}

describe('HttpPayloadResolver', () => {
  const incoming = {
    initiatorId: 1,
    data: new JsonClass({ temperature: 25.5, nested: { v: 1 } }),
  };

  test('извлекает поле JSON по пути JSONtemperature', () => {
    const value = HttpPayloadResolver.resolve(
      'JSONtemperature',
      true,
      incoming,
    );

    expect(value).toBe(25.5);
  });

  test('asString сериализует объект', () => {
    expect(HttpPayloadResolver.asString({ a: 1 })).toBe('{"a":1}');
  });
});

describe('HttpRequestBuilder', () => {
  test('формирует URL, метод, заголовки и JSON-тело', () => {
    const block = minimalHttpBlock();
    const incoming = {
      initiatorId: 1,
      data: new JsonClass({ temperature: 25.5 }),
    };

    const built = HttpRequestBuilder.build(block, incoming);

    expect(built.url).toBe('http://127.0.0.1/predict');
    expect(built.method).toBe('POST');
    expect(built.headers['X-Test']).toBe('static');
    expect(built.headers['X-From-Block']).toBe('25.5');
    expect(built.headers['Content-Type']).toContain('application/json');
    expect(typeof built.body).toBe('string');
    expect(built.body).toContain('25.5');
  });

  test('тело OTHERS для строкового typeRequestData', () => {
    const block = minimalHttpBlock({
      requestData: {
        typeRequestData: EDataTypes.STRING,
        requestHeaders: [],
        requestBody: {
          type: IHttpClientRequestDataBodyTypes.OTHERS,
          jsonConfiguration: null,
          formDataConfiguration: null,
          isOtherTypes: true,
        },
      },
    });
    const incoming = {
      initiatorId: 1,
      data: new NumberClass(42),
    };

    const built = HttpRequestBuilder.build(block, incoming);

    expect(built.body).toBe('42');
  });
});