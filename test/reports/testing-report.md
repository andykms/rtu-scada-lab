# Отчёт о модульном и интеграционном тестировании ядра rtu-scada-lab

Дата прогона: 2026-03-18  
Репозиторий: https://github.com/andykms/rtu-scada-lab  
Объект тестирования: программное ядро `src/electron` (режим Node.js, без GUI Electron/Angular)

---

## 9.1 Инструменты и окружение

| Параметр | Значение |
|----------|----------|
| ОС | Windows 10 (build 26300) |
| Node.js | v22.22.3 |
| npm | 10.9.8 |
| TypeScript | 7.0.2 |
| Jest | 29.7.0 |
| @types/jest | 29.5.14 |
| Способ выполнения тестов | Сборка `npm run build:electron` → CommonJS в `dist/electron`, затем Jest по скомпилированным модулям |
| Обоснование выбора | В проекте TypeScript **7.0.2**; зрелая поддержка `ts-jest` для TS 7 на момент настройки не гарантирована. Тесты написаны на JavaScript и импортируют ядро из `dist/electron` через `test/helpers/paths.js`. Покрытие строится по source maps на исходники `src/electron`. |
| Имитация оборудования | Локальные TCP-серверы (`net`), локальный HTTP-сервер прогноза (`http`/`express`), тестовые `IQueueWorker` |
| Реальная MySQL | **Не настроена** в текущем окружении (`TEST_MYSQL_HOST` отсутствует). Тесты IT-20…IT-24 и запись прогноза в БД **реализованы**, но **пропущены** (`skip`). |

---

## 9.2 Перечень созданных файлов

### Конфигурация и скрипты

| Файл | Назначение |
|------|------------|
| `jest.config.cjs` | Проекты Jest: `unit`, `integration`, `mysql` |
| `package.json` | Команды `test`, `test:unit`, `test:integration`, `test:integration:mysql`, `test:coverage`, `*:report` |
| `test/.env.mysql.example` | Пример переменных для MySQL-тестов |
| `.gitignore` | Игнор отчётов coverage/json и локальных `.env` |

### Исправления ядра

| Файл | Изменение |
|------|-----------|
| `src/electron/classes/tools/queue-list/queue-list.class.ts` | Исправление обновления `tail` в `push` и обнуления `tail` в `pop` |

### Хелперы

| Файл | Назначение |
|------|------------|
| `test/helpers/paths.js` | `requireElectron()` |
| `test/helpers/wait.js` | `waitForCondition` / ожидание событий |
| `test/helpers/control-filters.js` | Пустой `IControlFilters` |
| `test/helpers/fake-worker.js` | Тестовый `IQueueWorker` |
| `test/helpers/local-tcp-server.js` | Локальный TCP-имитатор |
| `test/helpers/local-http-server.js` | HTTP `/predict` |
| `test/helpers/load-mysql-env.js` | Загрузка `test/.env.mysql` |
| `test/helpers/jest-timeout-*.js` | Таймауты Jest по проектам |

### Модульные тесты (`test/unit/`)

`data-types`, `queue-list`, `event-emitter`, `worker-event-emitter`, `converter-type`, `converter-value`, `converter-filter`, `control-filter`, `control-service`, `orchestrator`, `message-queue`, `database-query`, `database-payload`, `http-request`, `http-response`, `scenario-expect`

### Интеграционные тесты (`test/integration/`)

`data-pipeline` (IT-01…07), `tcp-client` (IT-08…13), `prediction-pipeline` (IT-14…19 + MySQL-часть), `diagnostic-scenarios` (IT-25…32), `mysql-database` (IT-20…24)

Существующие скрипты `test/create-sqlite.js`, `test/read-sqlite.js`, `test/predict-temperature-server.js` **не удалялись**.

---

## 9.3 Результаты модульного тестирования

Сводка последнего прогона: **16 наборов, 84 теста, 84 пройдено, 0 не пройдено**.

| ID | Класс | Проверяемая функция | Условия / вход | Ожидаемый результат | Фактический | Статус |
|----|-------|---------------------|----------------|---------------------|-------------|--------|
| UT-Q1 | QueueList | FIFO | 10,20,30 | 10,20,30,null | совпало | Пройден |
| UT-Q2 | QueueList | pop пустой | — | null | null | Пройден |
| UT-Q3 | QueueList | повторное использование | push/pop/push | порядок сохранён | совпало | Пройден |
| UT-Q4 | QueueList | чередование | A,B → pop → C | A,B,C | совпало | Пройден |
| UT-DT | Number/String/Boolean/Json/Array/Bytes | унификация | типовые значения | dataType + getNativeValue | совпало | Пройден |
| UT-EE | BaseEventEmmiterTool | multi-subscribe / delete | payload | все подписчики / нет вызова | совпало | Пройден |
| UT-WEE | EventEmitterTool | mock выхода / ошибки | setOutputMock | подмена и сброс | совпало | Пройден |
| UT-CT | ConverterTypeTransformer | STRING↔NUMBER, JSON path | "25.5", nested JSON | числа/поля | совпало; STRING→JSON не поддерживается (ошибка пайплайна) | Пройден |
| UT-CV | ConverterValueTransformer | ×÷+−, FORMULA, строки | 200→`x*0.1+5` | 25 | совпало | Пройден |
| UT-CF | ConverterFilterMatcher | допуск/отклонение | числовые границы | boolean | совпало | Пройден |
| UT-CTRL | ControlFilterMatcher | диапазон 15…35 | 14.9…40 | true/false по таблице | совпало | Пройден |
| UT-CS | ControlTool | WARNING / EXTREME | мок оркестратора | события + stop send | совпало | Пройден |
| UT-OR | OrchestratorTool | маршрутизация 1→[2,3] | граф | 2 вызова addMessage | совпало | Пройден |
| UT-MQ | MessageQueueTool | READY / буфер / тип | статусы | доставка FIFO / ошибка типа | совпало | Пройден |
| UT-DQ | DatabaseQueryBuilder | INSERT MySQL | predict fields | SQL `?` + params | совпало | Пройден |
| UT-DP | DatabasePayloadResolver | JSON поля | probability_failure… | 15.5, 120 | совпало | Пройден |
| UT-HTTP | HttpRequestBuilder / ResponseExtractor | сборка/извлечение | Response JSON | пакет | совпало | Пройден |
| UT-SC | ScenarioExpectMatcher | числовое ожидание | session received | match true/false | совпало | Пройден |

Полный машиночитаемый журнал: `test/reports/unit-results.json`.

---

## 9.4 Результаты интеграционного тестирования

Сводка (проект `integration`): **4 набора, 30 тестов, 28 пройдено, 0 не пройдено, 2 пропущено** (MySQL-часть без env).

| ID | Компоненты | Процесс | Условия | Ожидание | Факт | Статус |
|----|------------|---------|---------|----------|------|--------|
| IT-01 | EventEmitter+Control+Orchestrator+MQ + fake workers | допустимый пакет 25 | диапазон 15–35 | доставка двум получателям | доставлено | Пройден |
| IT-02 | то же | разветвление | граф 1→[2,3] | идентичные данные | совпало | Пройден |
| IT-03 | то же | WARNING на 40 | MISMATCH→WARNING | событие warning, маршрутизация по контракту | совпало | Пройден |
| IT-04 | то же | EXTREME_MESSAGE | авария | нет доставки получателям | совпало | Пройден |
| IT-05 | MessageQueue+StatusEmitter | буферизация | PROCESSES→READY | FIFO 3 пакета | совпало | Пройден |
| IT-06 | MessageQueue | несовместимый тип | STRING→NUMBER worker | ошибка, нет input | совпало | Пройден |
| IT-07 | ConverterWorker (реальный) | STRING→NUMBER | "25.5" | 25.5 у получателя | совпало | Пройден |
| IT-08…13 | TcpClientWorker + local TCP | connect/rx/tx/disconnect/reconnect/fail | 127.0.0.1:dynamic | статусы и байты | совпало | Пройден |
| IT-14…19 | HttpClientWorker + local HTTP | прогноз JSON / ошибки | `/predict` | JSON 15.5/120; ошибки сети/тела | совпало; IT-17: HTTP 500 при валидном JSON может быть извлечён (ограничение клиента) | Пройден |
| IT-25…32 | ScenariosTool + оркестратор/MQ | сценарии | EXPECT/MOCK/DISABLE | passed / структура результата | совпало | Пройден |
| IT-20…24 | MysqlDatabaseClient + DatabaseWorker | запись MySQL | diagnostics_test | SELECT совпадает | **не выполнялись** (нет MySQL) | Пропущено |
| HTTP→MySQL | HttpClient + DatabaseWorker + MySQL | полный маршрут прогноза | TEST_MYSQL_* | строка в таблице | **не выполнялись** | Пропущено |

**Реальные компоненты:** брокеры, ControlTool, OrchestratorTool, MessageQueueTool, ConverterWorker, TcpClientWorker, HttpClientWorker, ScenariosTool, DatabaseQueryBuilder/PayloadResolver.  
**Имитаторы:** локальные TCP/HTTP, тестовые queue-workers, отсутствие физического оборудования кафедры.

Журнал: `test/reports/integration-results.json`, `test/reports/mysql-results.json`.

---

## 9.5 Сводные результаты

| Вид тестирования | Наборов | Тестов | Пройдено | Не пройдено | Пропущено |
|------------------|---------|--------|----------|-------------|-----------|
| Модульное (`unit`) | 16 | 84 | 84 | 0 | 0 |
| Интеграционное без обязательной MySQL (`integration`) | 4 | 30 | 28 | 0 | 2 |
| Интеграционное MySQL-проект (`mysql`) | 2* | 14 | 7 | 0 | 7 |
| **Итого доступный прогон unit+integration** | **20** | **114** | **112** | **0** | **2** |

\* В mysql-проекте `mysql-database.test.js` целиком skipped без env; HTTP-часть `prediction-pipeline` выполняется повторно.

---

## 9.6 Покрытие кода

Область измерения: `dist/electron/classes/**` и `dist/electron/tools/**` (исключены `main.js`, `preload.js`), с проекцией на `src/electron` через source maps.

### Общий итог (unit + integration)

| Метрика | Покрытие |
|---------|----------|
| Statements | **25.74 %** (1354 / 5259) |
| Branches | **14.31 %** (381 / 2661) |
| Functions | **28.22 %** (295 / 1045) |
| Lines | **26.10 %** (1337 / 5121) |

Низкий общий процент объясняется тем, что в collectCoverageFrom входит всё ядро (Modbus, MQTT, COM, API entry, media/graphs workers и т.д.), тогда как тесты целенаправленно покрывают приоритетные алгоритмы диплома.

### Покрытие приоритетных классов (Lines %)

| Класс | Lines % |
|-------|---------|
| QueueList | 96.29 |
| BaseEventEmmiterTool | 100 |
| OrchestratorTool | 92.85 |
| ControlTool | 76.31 |
| TcpClientWorker | ~85.7 |
| DatabaseQueryBuilder | 79.59 |
| DatabasePayloadResolver | 75 |
| MessageQueueTool | 66.25 |
| ConverterValueTransformer | 58.33 |
| ControlFilterMatcher | 45.19 |
| ConverterTypeTransformer | 31.12 |
| ScenarioExpectMatcher | 18.02 |

Отчёты: `test/reports/coverage/` (HTML, lcov, `coverage-summary.json`).

---

## 9.7 Выявленные и исправленные ошибки

### Дефект 1. QueueList — потеря элементов при нескольких push

1. **Класс:** `QueueList`  
2. **Описание:** в `push` при непустой очереди не обновлялась ссылка `tail`; в `pop` при извлечении последнего элемента `tail` не обнулялся.  
3. **Условия:** ≥2 последовательных `push`, затем `pop`.  
4. **Тест:** `QueueList — очередь сообщений` / FIFO и «несколько push».  
5. **Первичный факт:** после `push(10); push(20); push(30)` извлекался только `10`, далее `null` (потеря 20 и 30).  
6. **Исправление:** `this.tail = newNode` в ветке `else if (this.tail)`; при опустошении `this.tail = null`.  
7. **Повторный запуск:** все 84 unit-теста зелёные, включая queue-list.

### Зафиксированные ограничения поведения (не дефекты исправления)

- `ConverterTypeTransformer` **не поддерживает** направление STRING→JSON (ожидается ошибка пайплайна) — отражено в unit-тесте.  
- `HttpClientWorker` / extractor: при HTTP 500 и валидном JSON-теле ответ может быть извлечён без отдельной проверки статуса (IT-17).  
- `EventEmitterTool.emitWorkerEvent` использует `Promise.race`, а не ожидание всех подписчиков — соответствует контракту реализации.

Других подтверждённых дефектов ядра в рамках прогона не выявлено.

---

## 9.8 Листинги для курсовой работы

### Листинг 1. FIFO очереди (модульный)

Файл: `test/unit/queue-list.test.js`

```javascript
test('извлечение элементов в порядке FIFO', () => {
  const queue = new QueueList();
  queue.push(10);
  queue.push(20);
  queue.push(30);
  expect(queue.pop()).toBe(10);
  expect(queue.pop()).toBe(20);
  expect(queue.pop()).toBe(30);
  expect(queue.pop()).toBeNull();
});
```

Проверяется порядок FIFO структуры сообщений. Данные готовятся прямыми `push`. Успех — совпадение последовательности извлечения.

### Листинг 2. Контроль числового диапазона (модульный, параметризованный)

Файл: `test/unit/control-filter.test.js`

```javascript
test.each([
  [14.9, false], [15, true], [25, true], [35, true], [35.1, false], [40, false],
])('контроль значения %s: ожидаемое соответствие %s', (value, expected) => {
  const data = new NumberClass(value);
  expect(matcher.match(data, filters)).toBe(expected);
});
```

Проверяется `ControlFilterMatcher` при `moreOrEqualThan: 15`, `lessOrEqualThan: 35`. Диапазон — искусственный для алгоритма, не эксплуатационный предел оборудования.

### Листинг 3. Маршрутизация после контроля (интеграционный IT-01)

Файл: `test/integration/data-pipeline.test.js`  
Участники: `EventEmitterTool`, `ControlTool`, `OrchestratorTool`, `MessageQueueTool`, тестовые получатели. Источник эмитит `NumberClass(25)`; ожидается доставка обоим получателям графа.

### Листинг 4. TCP-клиент (интеграционный IT-09)

Файл: `test/integration/tcp-client.test.js`  
Реальный `TcpClientWorker` + локальный `net.Server` на динамическом порту; сервер отправляет `"25.5"`, клиент формирует числовой пакет.

### Листинг 5. Диагностический сценарий (интеграционный IT-25)

Файл: `test/integration/diagnostic-scenarios.test.js`  
Реальный `ScenariosTool`: simulate + EXPECT; успех при `result.passed === true`.

---

## 9.9 Инструкция по повторному запуску

Из корня репозитория:

```bash
npm install
npm run build:electron

# Модульные
npm run test:unit
npm run test:unit:report

# Интеграционные (без обязательной MySQL)
npm run test:integration
npm run test:integration:report

# Покрытие
npm run test:coverage

# Полный основной набор
npm test
```

### MySQL

1. Создайте БД `diagnostics_test` (или имя из env).  
2. Скопируйте `test/.env.mysql.example` → `test/.env.mysql` и заполните.  
3. Либо экспортируйте `TEST_MYSQL_HOST`, `TEST_MYSQL_PORT`, `TEST_MYSQL_USER`, `TEST_MYSQL_PASSWORD`, `TEST_MYSQL_DATABASE`.  
4. Запуск:

```bash
npm run test:integration:mysql
npm run test:mysql:report
```

### Скриншоты для курсовой

Рекомендуется сохранить вывод терминала после `npm run test:unit`, `npm run test:integration`, `npm run test:coverage` и HTML-отчёт `test/reports/coverage/index.html`.

Расположение отчётов:

- `test/reports/unit-results.json`
- `test/reports/integration-results.json`
- `test/reports/mysql-results.json`
- `test/reports/coverage/`
- `test/reports/testing-report.md` (этот файл)

---

## 9.10 Ограничения проведённого тестирования

1. Тестировалось **ядро без GUI** Electron/Angular.  
2. **Физическое оборудование кафедры** не использовалось.  
3. Использованы **локальные TCP/HTTP-имитаторы**, не промышленные контроллеры.  
4. Значения прогноза `{15.5, 120}` — **фиксированные тестовые**, не оценка точности модели.  
5. Нет гарантий **жёсткого реального времени**.  
6. Протоколы **MQTT, Modbus RTU/TCP, COM, OPC UA** в данном наборе **не покрыты** интеграционными тестами.  
7. Запись в **реальную MySQL** в текущем окружении **не выполнялась** (тесты реализованы, нужна локальная настройка).  
8. Системное тестирование через GUI проводится разработчиком отдельно.  
9. TCP — потоковый протокол; границы сообщений не гарантированы самим TCP, если приложением не задан фрейминг.  
10. Общее покрытие всего ядра ~26 % Lines; приоритетные алгоритмы покрыты существенно выше (см. §9.6).

---

## Краткая сводка для разработчика

| Показатель | Значение |
|------------|----------|
| Создано | Jest-конфиг, хелперы, 16 unit + 5 integration файлов, отчёты, пример MySQL env |
| Изменено | `package.json`, `.gitignore`, `QueueList` |
| Выполнено (unit+integration) | 114 тестов |
| Пройдено | 112 |
| Не пройдено | 0 |
| Пропущено | 2 (+7 в mysql-проекте без БД) |
| Дефекты | 1 найден и исправлен (`QueueList`) |
| Покрытие Lines (ядро целиком) | 26.10 % |
| Команды | `npm test`, `npm run test:unit`, `npm run test:integration`, `npm run test:coverage`, `npm run test:integration:mysql` |
