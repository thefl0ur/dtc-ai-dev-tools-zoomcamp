// jest.config.js
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  collectCoverageFrom: [
    "backend/**/*.js",
    "!backend/node_modules/**",
    "!backend/package-lock.json",
  ],
  coverageReporters: ["text", "lcov", "html"],
  setupFilesAfterEnv: [],
  testTimeout: 30000,
  maxWorkers: 1, // Run tests in sequence to avoid port conflicts
};
