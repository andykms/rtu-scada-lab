/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/unit/**/*.test.js'],
      clearMocks: true,
      restoreMocks: true,
      setupFilesAfterEnv: ['<rootDir>/test/helpers/jest-timeout-unit.js'],
    },
    {
      displayName: 'integration',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/integration/**/*.test.js'],
      testPathIgnorePatterns: ['<rootDir>/test/integration/mysql-database.test.js'],
      clearMocks: true,
      restoreMocks: true,
      setupFilesAfterEnv: ['<rootDir>/test/helpers/jest-timeout-integration.js'],
    },
    {
      displayName: 'mysql',
      testEnvironment: 'node',
      testMatch: [
        '<rootDir>/test/integration/mysql-database.test.js',
        '<rootDir>/test/integration/prediction-pipeline.test.js',
      ],
      clearMocks: true,
      restoreMocks: true,
      setupFilesAfterEnv: ['<rootDir>/test/helpers/jest-timeout-mysql.js'],
    },
  ],
  coverageDirectory: '<rootDir>/test/reports/coverage',
  coverageReporters: ['text', 'html', 'lcov', 'json-summary'],
  collectCoverageFrom: [
    'dist/electron/classes/**/*.js',
    'dist/electron/tools/**/*.js',
    '!**/main.js',
    '!**/preload.js',
  ],
};
