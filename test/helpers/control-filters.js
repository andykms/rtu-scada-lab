/**
 * Пустые фильтры контроля (все конфигурации null) — форма IControlFilters.
 */
function emptyControlFilters() {
  return {
    numberConfig: null,
    stringConfig: null,
    arrayNumbersConfig: null,
    arrayStringsConfig: null,
    bytesConfig: null,
    jsonConfig: null,
    booleanConfig: null,
    mediaConfig: null,
  };
}

module.exports = {
  emptyControlFilters,
};