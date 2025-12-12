// tests/backend-api.test.js
const request = require("supertest");
const { app } = require("./test-server");
const { startTestServer, stopTestServer } = require("./test-helpers");

describe("Backend API Integration Tests", () => {
  beforeAll(async () => {
    await startTestServer();
  });

  afterAll((done) => {
    stopTestServer(done);
  });

  describe("GET /api/languages", () => {
    test("should return supported programming languages", async () => {
      const response = await request(app).get("/api/languages").expect(200);

      expect(response.body).toHaveProperty("languages");
      expect(response.body.languages).toEqual(
        expect.arrayContaining(["javascript", "python", "java", "cpp"]),
      );
    });
  });

  describe("POST /api/execute", () => {
    test("should execute JavaScript code successfully", async () => {
      const code = 'console.log("Hello, world!");';
      const response = await request(app)
        .post("/api/execute")
        .send({ code, language: "javascript" })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("output");
    });

    test("should return error for invalid language", async () => {
      const code = 'console.log("Hello, world!");';
      const response = await request(app)
        .post("/api/execute")
        .send({ code, language: "invalid" })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    test("should require both code and language", async () => {
      const response = await request(app)
        .post("/api/execute")
        .send({ code: "" })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/rooms", () => {
    test("should create a new room successfully", async () => {
      const response = await request(app)
        .post("/api/rooms")
        .send({
          roomId: "TEST123",
          userInfo: { username: "testUser" },
        })
        .expect(201);

      expect(response.body).toHaveProperty("roomId", "TEST123");
      expect(response.body).toHaveProperty(
        "message",
        "Room created successfully",
      );
    });

    test("should return error for missing parameters", async () => {
      const response = await request(app)
        .post("/api/rooms")
        .send({ roomId: "TEST123" }) // Missing userInfo
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    test("should return conflict for existing room", async () => {
      // First, create the room
      await request(app)
        .post("/api/rooms")
        .send({
          roomId: "EXISTING",
          userInfo: { username: "testUser" },
        })
        .expect(201);

      // Then try to create it again
      const response = await request(app)
        .post("/api/rooms")
        .send({
          roomId: "EXISTING",
          userInfo: { username: "anotherUser" },
        })
        .expect(409);

      expect(response.body).toHaveProperty("error", "Room already exists");
    });
  });

  describe("GET /api/rooms/:roomId", () => {
    test("should return room information", async () => {
      // First create a room
      await request(app)
        .post("/api/rooms")
        .send({
          roomId: "GETTEST",
          userInfo: { username: "testUser" },
        })
        .expect(201);

      const response = await request(app).get("/api/rooms/GETTEST").expect(200);

      expect(response.body).toHaveProperty("roomId", "GETTEST");
      expect(response.body).toHaveProperty("users");
      expect(response.body).toHaveProperty("code");
    });

    test("should return 404 for non-existent room", async () => {
      const response = await request(app)
        .get("/api/rooms/NONEXISTENT")
        .expect(404);

      expect(response.body).toHaveProperty("error", "Room not found");
    });
  });
});
