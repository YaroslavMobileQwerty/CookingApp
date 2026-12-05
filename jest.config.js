/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // jest-expo maps the `~/…` aliases from tsconfig.json `paths`.
  setupFiles: ['<rootDir>/jest/setup.ts'],
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
};
