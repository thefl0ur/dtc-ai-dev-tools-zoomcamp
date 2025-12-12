// server.js
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const { NodeVM } = require("vm2");
const helmet = require("helmet");

const app = express();
const server = http.createServer(app);

// Enable CORS for all routes
app.use(cors());

// Middleware
app.use(helmet());
app.use(express.json());

// Define API routes before socket.io initialization
// API Routes
app.get("/api/languages", (req, res) => {
  res.json({
    languages: ["javascript", "python", "java", "cpp"],
  });
});

app.post("/api/execute", async (req, res) => {
  const { code, language } = req.body;

  if (!code || !language) {
    return res.status(400).json({ error: "Code and language are required" });
  }

  try {
    let result;

    switch (language) {
      case "javascript":
        result = await executeJavaScript(code);
        break;
      case "python":
        result = await executePython(code);
        break;
      case "java":
        result = await executeJava(code);
        break;
      case "cpp":
        result = await executeCpp(code);
        break;
      default:
        return res
          .status(400)
          .json({ error: `Unsupported language: ${language}` });
    }

    res.json({
      success: true,
      output: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/rooms", (req, res) => {
  const { roomId, userInfo } = req.body;

  if (!roomId || !userInfo) {
    return res
      .status(400)
      .json({ error: "Room ID and user info are required" });
  }

  if (rooms.has(roomId)) {
    return res.status(409).json({ error: "Room already exists" });
  }

  rooms.set(roomId, {
    users: [userInfo],
    code: "// Write your code here",
  });

  res.status(201).json({
    roomId,
    message: "Room created successfully",
  });
});

app.get("/api/rooms/:roomId", (req, res) => {
  const { roomId } = req.params;

  const room = rooms.get(roomId);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  res.json({
    roomId,
    users: room.users,
    code: room.code,
  });
});

const io = socketIo(server, {
  cors: {
    origin: "*", // In production, specify your frontend domain
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// In-memory storage for rooms and code
// In a real application, you would use a database
const rooms = new Map();
const roomCodes = new Map();

// API Routes
app.get("/api/languages", (req, res) => {
  res.json({
    languages: ["javascript", "python", "java", "cpp"],
  });
});

app.post("/api/execute", async (req, res) => {
  const { code, language } = req.body;

  if (!code || !language) {
    return res.status(400).json({ error: "Code and language are required" });
  }

  try {
    let result;

    switch (language) {
      case "javascript":
        result = await executeJavaScript(code);
        break;
      case "python":
        result = await executePython(code);
        break;
      case "java":
        result = await executeJava(code);
        break;
      case "cpp":
        result = await executeCpp(code);
        break;
      default:
        return res
          .status(400)
          .json({ error: `Unsupported language: ${language}` });
    }

    res.json({
      success: true,
      output: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/rooms", (req, res) => {
  const { roomId, userInfo } = req.body;

  if (!roomId || !userInfo) {
    return res
      .status(400)
      .json({ error: "Room ID and user info are required" });
  }

  if (rooms.has(roomId)) {
    return res.status(409).json({ error: "Room already exists" });
  }

  rooms.set(roomId, {
    users: [userInfo],
    code: "// Write your code here",
  });

  res.status(201).json({
    roomId,
    message: "Room created successfully",
  });
});

app.get("/api/rooms/:roomId", (req, res) => {
  const { roomId } = req.params;

  const room = rooms.get(roomId);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  res.json({
    roomId,
    users: room.users,
    code: room.code,
  });
});

// WebSocket connection handling
io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  socket.on("join-room", (data) => {
    const { roomId, username } = data;

    socket.join(roomId);

    // Add user to room
    if (!rooms.has(roomId)) {
      rooms.set(roomId, { users: [], code: "// Write your code here" });
    }

    const room = rooms.get(roomId);
    room.users.push({ id: socket.id, username });

    // Notify other users in the room
    socket.to(roomId).emit("user_joined", {
      username,
      roomId,
      timestamp: Date.now(),
    });

    // Send current code to new user
    socket.emit("code_update", {
      code: room.code,
      username: "system",
      timestamp: Date.now(),
    });

    console.log(`${username} joined room ${roomId}`);
  });

  socket.on("code_update", (data) => {
    const { roomId, username, code } = data;

    // Update code in memory
    if (rooms.has(roomId)) {
      rooms.get(roomId).code = code;
    }

    // Broadcast to all other users in the room
    socket.to(roomId).emit("code_update", {
      code,
      username,
      timestamp: Date.now(),
    });
  });

  socket.on("execution_request", (data) => {
    const { roomId, username, code, language } = data;

    // Broadcast execution request to other users
    socket.to(roomId).emit("execution_request", {
      username,
      language,
      timestamp: Date.now(),
    });
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);

    // Find and remove user from rooms
    for (let [roomId, room] of rooms) {
      const userIndex = room.users.findIndex((user) => user.id === socket.id);
      if (userIndex !== -1) {
        const username = room.users[userIndex].username;
        room.users.splice(userIndex, 1);

        // Notify other users
        socket.to(roomId).emit("user_left", {
          username,
          timestamp: Date.now(),
        });

        console.log(`${username} left room ${roomId}`);

        // Remove room if empty (with some delay to prevent premature cleanup)
        if (room.users.length === 0) {
          setTimeout(() => {
            if (rooms.has(roomId) && rooms.get(roomId).users.length === 0) {
              rooms.delete(roomId);
              console.log(`Room ${roomId} removed (empty)`);
            }
          }, 30000); // Clean up room after 30 seconds if still empty
        }
        break;
      }
    }
  });
});

// Safe JavaScript execution using vm2
async function executeJavaScript(code) {
  return new Promise((resolve, reject) => {
    try {
      const vm = new NodeVM({
        timeout: 3000, // 3 second timeout
        sandbox: {
          console: {
            log: (...args) => {
              // Capture console output
              resolve(
                args
                  .map((arg) =>
                    typeof arg === "object" ? JSON.stringify(arg) : String(arg),
                  )
                  .join(" "),
              );
            },
          },
        },
      });

      // Execute the code and return the result
      const result = vm.run(`(function() { ${code} })()`);
      resolve(result || "Code executed successfully");
    } catch (error) {
      reject(error);
    }
  });
}

// For other languages, we would typically use external services or run in containers
// For this implementation, we'll return a placeholder
async function executePython(code) {
  return `Python execution: ${code.substring(0, 100)}...`;
}

async function executeJava(code) {
  return `Java execution: ${code.substring(0, 100)}...`;
}

async function executeCpp(code) {
  return `C++ execution: ${code.substring(0, 100)}...`;
}

// Only start the server if this file is run directly (not when imported for testing)
if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Export for testing
module.exports = { app, server, io, rooms };
