// tests/setup.js
const { startTestServer } = require('./test-helpers');

module.exports = async () => {
  await startTestServer();
  console.log('Test server started for all tests');
};
