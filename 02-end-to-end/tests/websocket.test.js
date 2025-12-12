// tests/websocket.test.js
const io = require("socket.io-client");
const { startTestServer, stopTestServer } = require("./test-helpers");

describe("WebSocket/Socket.IO Integration Tests", () => {
  let clientSocket1;
  let clientSocket2;

  beforeAll(async () => {
    await startTestServer();
  });

  afterAll((done) => {
    // Close all connections
    if (clientSocket1) {
      clientSocket1.disconnect();
    }
    if (clientSocket2) {
      clientSocket2.disconnect();
    }
    stopTestServer(done);
  });

  test("should allow clients to connect and join rooms", (done) => {
    clientSocket1 = io("http://localhost:3001", {
      query: { roomId: "TESTROOM", user: "user1" },
      transports: ["websocket"],
    });

    clientSocket1.on("connect", () => {
      expect(clientSocket1.connected).toBe(true);
      done();
    });

    clientSocket1.on("connect_error", (error) => {
      done(error);
    });
  });

  test("should allow real-time code sharing between users in same room", (done) => {
    const testRoomId = "COLLABTEST";
    const testUser1 = "user1";
    const testUser2 = "user2";
    const testCode = 'console.log("test code");';

    let user1Connected = false;
    let user2Connected = false;
    let codeReceived = false;

    clientSocket1 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser1 },
      transports: ["websocket"],
    });

    clientSocket2 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser2 },
      transports: ["websocket"],
    });

    clientSocket1.on("connect", () => {
      clientSocket1.emit("join-room", {
        roomId: testRoomId,
        username: testUser1,
      });
      user1Connected = true;

      // Once both users are connected and joined, send code update
      if (user1Connected && user2Connected) {
        clientSocket1.emit("code_update", {
          roomId: testRoomId,
          username: testUser1,
          code: testCode,
          timestamp: Date.now(),
        });
      }
    });

    clientSocket2.on("connect", () => {
      clientSocket2.emit("join-room", {
        roomId: testRoomId,
        username: testUser2,
      });
      user2Connected = true;

      // Listen for code updates from other users
      clientSocket2.on("code_update", (data) => {
        // Check if this is the code update from user1 (not the initial system message)
        if (data.username === testUser1 && data.code === testCode) {
          expect(data.code).toBe(testCode);
          expect(data.username).toBe(testUser1);
          codeReceived = true;

          // If both conditions are met, the test passes
          if (codeReceived) {
            done();
          }
        }
      });

      // Once both users are connected and joined, send code update
      if (user1Connected && user2Connected) {
        clientSocket1.emit("code_update", {
          roomId: testRoomId,
          username: testUser1,
          code: testCode,
          timestamp: Date.now(),
        });
      }
    });

    // Set a timeout to prevent hanging
    setTimeout(() => {
      if (!codeReceived) {
        done(new Error("Timeout waiting for code update"));
      }
    }, 5000);
  }, 10000); // 10 second timeout for this test

  test("should notify when users join and leave rooms", (done) => {
    const testRoomId = "NOTIFYTEST";
    const testUser1 = "notifyUser1";
    const testUser2 = "notifyUser2";

    let userJoinedReceived = false;
    let userLeftReceived = false;

    clientSocket1 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser1 },
      transports: ["websocket"],
    });

    clientSocket2 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser2 },
      transports: ["websocket"],
    });

    clientSocket1.on("connect", () => {
      clientSocket1.emit("join-room", {
        roomId: testRoomId,
        username: testUser1,
      });
    });

    clientSocket2.on("connect", () => {
      // Listen for user_joined event
      clientSocket1.on("user_joined", (data) => {
        expect(data.username).toBe(testUser2);
        expect(data.roomId).toBe(testRoomId);
        userJoinedReceived = true;
      });

      // Listen for user_left event
      clientSocket1.on("user_left", (data) => {
        expect(data.username).toBe(testUser2);
        expect(data.roomId).toBe(testRoomId);
        userLeftReceived = true;

        if (userJoinedReceived && userLeftReceived) {
          done();
        }
      });

      clientSocket2.emit("join-room", {
        roomId: testRoomId,
        username: testUser2,
      });

      // Wait a bit and then disconnect client2 to trigger user_left event
      setTimeout(() => {
        clientSocket2.disconnect();
      }, 1000);
    });

    setTimeout(() => {
      if (!userJoinedReceived || !userLeftReceived) {
        done(new Error("Timeout waiting for join/leave notifications"));
      }
    }, 7000);
  }, 10000);

  test("should allow execution request broadcasting", (done) => {
    const testRoomId = "EXECUTETEST";
    const testUser1 = "execUser1";
    const testUser2 = "execUser2";
    const testCode = 'console.log("execute test");';
    const testLanguage = "javascript";

    let executionRequestReceived = false;

    clientSocket1 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser1 },
      transports: ["websocket"],
    });

    clientSocket2 = io("http://localhost:3001", {
      query: { roomId: testRoomId, user: testUser2 },
      transports: ["websocket"],
    });

    clientSocket1.on("connect", () => {
      clientSocket1.emit("join-room", {
        roomId: testRoomId,
        username: testUser1,
      });
    });

    clientSocket2.on("connect", () => {
      clientSocket2.emit("join-room", {
        roomId: testRoomId,
        username: testUser2,
      });

      // Listen for execution_request event
      clientSocket1.on("execution_request", (data) => {
        expect(data.username).toBe(testUser2);
        expect(data.language).toBe(testLanguage);
        executionRequestReceived = true;
        done();
      });

      // After both join, send execution request from client2
      setTimeout(() => {
        clientSocket2.emit("execution_request", {
          roomId: testRoomId,
          username: testUser2,
          code: testCode,
          language: testLanguage,
          timestamp: Date.now(),
        });
      }, 500);
    });

    setTimeout(() => {
      if (!executionRequestReceived) {
        done(new Error("Timeout waiting for execution request"));
      }
    }, 5000);
  }, 10000);
});
