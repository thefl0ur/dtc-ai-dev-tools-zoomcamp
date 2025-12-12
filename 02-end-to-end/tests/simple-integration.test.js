// tests/simple-integration.test.js
const request = require('supertest');
const io = require('socket.io-client');
const { app, server } = require('./test-server');
const { startTestServer, stopTestServer } = require('./test-helpers');

describe('Simple Integration Tests', () => {
  beforeAll(async () => {
    await startTestServer();
  });

  afterAll((done) => {
    stopTestServer(done);
  });

  describe('API Tests', () => {
    test('should get supported languages', async () => {
      const response = await request(app)
        .get('/api/languages')
        .expect(200);

      expect(response.body).toHaveProperty('languages');
      expect(response.body.languages).toEqual(
        expect.arrayContaining(['javascript', 'python', 'java', 'cpp'])
      );
    });

    test('should execute JavaScript code', async () => {
      const code = 'console.log("Hello from test!");';
      const response = await request(app)
        .post('/api/execute')
        .send({ code, language: 'javascript' })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('output');
    });
  });

  describe('WebSocket Tests', () => {
    test('should connect to WebSocket server', (done) => {
      const client = io('http://localhost:4001', {
        transports: ['websocket', 'polling']
      });

      client.on('connect', () => {
        expect(client.connected).toBe(true);
        client.disconnect();
        done();
      });

      client.on('connect_error', (error) => {
        done(error);
      });
    }, 10000);

    test('should handle room creation and joining', async () => {
      // Create room via API
      const roomId = 'SIMPLE_TEST';
      const response = await request(app)
        .post('/api/rooms')
        .send({
          roomId,
          userInfo: { username: 'testUser' }
        })
        .expect(201);

      expect(response.body).toHaveProperty('roomId', roomId);

      // Verify room exists
      const getResponse = await request(app)
        .get(`/api/rooms/${roomId}`)
        .expect(200);

      expect(getResponse.body.roomId).toBe(roomId);
      expect(getResponse.body.users).toHaveLength(1);
    });
  });
});
