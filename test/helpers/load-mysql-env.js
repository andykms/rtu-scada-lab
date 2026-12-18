const fs = require('fs');
const path = require('path');

const ENV_FILE = path.join(__dirname, '..', '.env.mysql');

/**
 * Простой разбор test/.env.mysql (KEY=VALUE, без кавычек).
 */
function loadMysqlEnvFile() {
  if (!fs.existsSync(ENV_FILE)) {
    return;
  }
  const text = fs.readFileSync(ENV_FILE, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (process.env[key] == null || process.env[key] === '') {
      process.env[key] = value;
    }
  }
}

function mysqlEnvConfigured() {
  return Boolean(process.env.TEST_MYSQL_HOST);
}

function mysqlConnectionConfig() {
  return {
    host: process.env.TEST_MYSQL_HOST ?? null,
    port: process.env.TEST_MYSQL_PORT
      ? Number(process.env.TEST_MYSQL_PORT)
      : 3306,
    username: process.env.TEST_MYSQL_USER ?? null,
    password: process.env.TEST_MYSQL_PASSWORD ?? null,
    databaseName: process.env.TEST_MYSQL_DATABASE ?? 'diagnostics_test',
  };
}

loadMysqlEnvFile();

module.exports = {
  loadMysqlEnvFile,
  mysqlEnvConfigured,
  mysqlConnectionConfig,
};