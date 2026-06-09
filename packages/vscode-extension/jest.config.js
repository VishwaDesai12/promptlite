module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
  moduleNameMapper: {
    '^@promptlite/core$': '<rootDir>/../core/src/index.ts',
    '^vscode$': '<rootDir>/tests/__mocks__/vscode.ts',
  },
};
