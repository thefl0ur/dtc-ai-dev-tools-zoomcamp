// tests/test-helpers.js
const { server } = require("./test-server");

let serverInstance = null;
let serverStarted = false;

// Start the server before tests (only once)
async function startTestServer() {
  if (serverStarted) {
    // Server is already running
    return Promise.resolve(4001);
  }

  return new Promise((resolve, reject) => {
    const port = 4001; // Use a different port for testing to avoid conflicts
    serverInstance = server.listen(port, () => {
      console.log(`Test server running on port ${port}`);
      serverStarted = true;
      resolve(port);
    });

    serverInstance.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        // Server is already running (probably from another test suite)
        console.log(`Server already running on port ${port}`);
        serverStarted = true;
        resolve(port);
      } else {
        reject(err);
      }
    });
  });
}

// Stop the server after all tests
function stopTestServer(done) {
  if (serverInstance && serverStarted) {
    serverInstance.close(() => {
      console.log("Test server closed");
      serverStarted = false;
      if (done) done();
    });
  } else if (done) {
    done();
    serverStarted = false;
  }
}

module.exports = {
  startTestServer,
  stopTestServer,
};
