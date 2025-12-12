// tests/frontend-backend.test.js
const request = require("supertest");
const { app, server, rooms } = require("./test-server");
const io = require("socket.io-client");
const { startTestServer, stopTestServer } = require("./test-helpers");

describe("Frontend-Backend Integration Tests", () => {
  let clientSocket;

  beforeAll(async () => {
    await startTestServer();
  });

  afterAll((done) => {
    if (clientSocket) {
      clientSocket.disconnect();
    }
    stopTestServer(done);
  });

  test("should allow complete workflow: create room, join, share code, execute", async () => {
    // Step 1: Create a room via API
    const roomId = "INTEGRATION_TEST";
    const username = "integrationUser";

    const createResponse = await request(app)
      .post("/api/rooms")
      .send({
        roomId: roomId,
        userInfo: { username: username },
      })
      .expect(201);

    expect(createResponse.body).toHaveProperty("roomId", roomId);

    // Step 2: Connect via WebSocket and join the room
    return new Promise((resolve, reject) => {
      clientSocket = io("http://localhost:3001", {
        query: { roomId: roomId, user: username },
        transports: ["websocket"],
      });

      let roomJoined = false;
      let codeUpdated = false;
      let executionRequested = false;

      clientSocket.on("connect", () => {
        clientSocket.emit("join-room", { roomId, username });

        // After joining, send a code update
        setTimeout(() => {
          const testCode = 'console.log("integration test");';
          clientSocket.emit("code_update", {
            roomId,
            username,
            code: testCode,
            timestamp: Date.now(),
          });
        }, 500);

        // After code update, request execution
        setTimeout(() => {
          clientSocket.emit("execution_request", {
            roomId,
            username,
            code: 'console.log("execute integration");',
            language: "javascript",
            timestamp: Date.now(),
          });
        }, 1000);
      });

      clientSocket.on("code_update", (data) => {
        if (data.code.includes("integration test")) {
          codeUpdated = true;
          // Verify that the code was also stored in the backend room
          const room = rooms.get(roomId);
          if (room && room.code.includes("integration test")) {
            executionRequested = true;
          }
        }
      });

      clientSocket.on("connect_error", (error) => {
        reject(new Error(`Connection error: ${error.message}`));
      });

      // Wait for all steps to complete
      setTimeout(() => {
        if (codeUpdated && executionRequested) {
          resolve();
        } else {
          reject(new Error("Not all integration steps completed successfully"));
        }
      }, 3000);
    });
  });

  test("should maintain state consistency across API and WebSocket", async () => {
    // Create a room
    const roomId = "STATE_TEST";
    const username = "stateUser";

    await request(app)
      .post("/api/rooms")
      .send({
        roomId: roomId,
        userInfo: { username: username },
      })
      .expect(201);

    // Verify room exists via API
    const getResponse = await request(app)
      .get(`/api/rooms/${roomId}`)
      .expect(200);

    expect(getResponse.body).toHaveProperty("roomId", roomId);
    expect(getResponse.body).toHaveProperty("users");
    expect(getResponse.body.users).toHaveLength(1);

    // Connect via WebSocket and update code
    return new Promise((resolve, reject) => {
      clientSocket = io("http://localhost:3001", {
        query: { roomId: roomId, user: username },
        transports: ["websocket"],
      });

      clientSocket.on("connect", () => {
        clientSocket.emit("join-room", { roomId, username });

        // Update the code via WebSocket
        setTimeout(() => {
          const newCode = 'function test() { return "updated"; }';
          clientSocket.emit("code_update", {
            roomId,
            username,
            code: newCode,
            timestamp: Date.now(),
          });
        }, 500);

        // After an additional delay, check that the API reflects the new code
        setTimeout(async () => {
          try {
            const updatedResponse = await request(app)
              .get(`/api/rooms/${roomId}`)
              .expect(200);

            expect(updatedResponse.body.code).toContain("function test()");
            resolve();
          } catch (error) {
            reject(error);
          }
        }, 1500);
      });

      clientSocket.on("connect_error", (error) => {
        reject(new Error(`Connection error: ${error.message}`));
      });
    });
  });

  test("should support multi-user collaboration scenario", async () => {
    const roomId = "COLLAB_TEST";
    const user1 = "collabUser1";
    const user2 = "collabUser2";

    // Create room with first user
    await request(app)
      .post("/api/rooms")
      .send({
        roomId: roomId,
        userInfo: { username: user1 },
      })
      .expect(201);

    // Connect two clients simultaneously
    return new Promise((resolve, reject) => {
      const client1 = io("http://localhost:3001", {
        query: { roomId: roomId, user: user1 },
        transports: ["websocket"],
      });

      let client2;

      client1.on("connect", () => {
        client1.emit("join-room", { roomId, username: user1 });

        // After client1 joins, connect client2
        setTimeout(() => {
          client2 = io("http://localhost:3001", {
            query: { roomId: roomId, user: user2 },
            transports: ["websocket"],
          });

          client2.on("connect", () => {
            client2.emit("join-room", { roomId, username: user2 });

            let user2ReceivedUpdate = false;

            // Client2 listens for code updates from client1
            client2.on("code_update", (data) => {
              if (
                data.username === user1 &&
                data.code.includes("multi-user test")
              ) {
                user2ReceivedUpdate = true;
                // Disconnect both clients and resolve
                client1.disconnect();
                client2.disconnect();
                resolve();
              }
            });

            // Client1 sends an update after a short delay
            setTimeout(() => {
              client1.emit("code_update", {
                roomId,
                username: user1,
                code: 'console.log("multi-user test");',
                timestamp: Date.now(),
              });
            }, 500);
          });

          client2.on("connect_error", (error) => {
            client1.disconnect();
            if (client2) client2.disconnect();
            reject(new Error(`Client2 connection error: ${error.message}`));
          });
        }, 500);
      });

      client1.on("connect_error", (error) => {
        if (client2) client2.disconnect();
        reject(new Error(`Client1 connection error: ${error.message}`));
      });
    });
  });
});
