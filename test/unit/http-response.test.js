const { requireElectron } = require('../helpers/paths');

const { HttpResponseExtractor } = requireElectron(
  'tools/workers/network-workers/http-client/http-response.extractor',
);
const { EDataTypes } = requireElectron('types/data-types/base-data-type.type');
const { EHttpClientResponseDataType } = requireElectron(
  'types/blocks/network-blocks/http-client/data-types/response/http-client.response-data-type.type',
);
const { EHttpClientResponseDataBodyType } = requireElectron(
  'types/blocks/network-blocks/http-client/data-types/response/body/http-client.response-data-body-type',
);

function bodyBlock() {
  return {
    blockId: 1,
    blockName: 'http',
    httpMethod: 'get',
    httpUrlWithoutQueryParams: 'http://127.0.0.1/',
    requestData: {
      typeRequestData: EDataTypes.NOTHING,
      requestHeaders: [],
      requestBody: {
        type: 0,
        jsonConfiguration: null,
        formDataConfiguration: null,
        isOtherTypes: false,
      },
    },
    responseData: {
      type: EHttpClientResponseDataType.FROM_BODY,
      fromHeaders: null,
      fromCookies: null,
      fromBody: {
        type: EHttpClientResponseDataBodyType.NON_FORM_DATA,
        formData: null,
        nonFormData: { typeRequestData: EDataTypes.JSON },
      },
    },
  };
}

describe('HttpResponseExtractor', () => {
  test('извлекает JSON-тело ответа', async () => {
    const body = {
      probability_failure: 15.5,
      remaining_working_hours: 120,
    };
    const response = new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

    const result = await HttpResponseExtractor.extract(bodyBlock(), response);

    expect(result.dataType).toBe(EDataTypes.JSON);
    expect(result.getNativeValue()).toEqual(body);
  });

  test('читает значение из заголовка', async () => {
    const block = {
      ...bodyBlock(),
      responseData: {
        type: EHttpClientResponseDataType.FROM_HEADERS,
        fromBody: null,
        fromCookies: null,
        fromHeaders: {
          headerName: 'X-Rate',
          typeRequestData: EDataTypes.STRING,
        },
      },
    };
    const response = new Response('', {
      status: 200,
      headers: { 'X-Rate': 'ok' },
    });

    const result = await HttpResponseExtractor.extract(block, response);

    expect(result.getNativeValue()).toBe('ok');
  });
});