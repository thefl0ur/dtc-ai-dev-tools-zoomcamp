// src/services/WebSocketService.js
import { io } from "socket.io-client";

class WebSocketService {
  constructor() {
    this.socket = null;
    this.eventHandlers = {};
  }

  connect(roomId, username, onConnect, onError) {
    if (typeof window === "undefined") return; // Skip if not in browser environment

    // Connect to the backend Socket.IO server
    this.socket = io("http://localhost:3001", {
      query: {
        roomId: encodeURIComponent(roomId),
        user: encodeURIComponent(username),
      },
    });

    this.socket.on("connect", () => {
      console.log(`Connected to server with socket ID: ${this.socket.id}`);
      // Join the specific room after connecting
      this.socket.emit("join-room", { roomId, username });

      if (onConnect) onConnect();
    });

    this.socket.on("disconnect", (reason) => {
      console.log("Disconnected from server:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("Connection error:", error);
      if (onError) onError(error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data);
    } else {
      console.warn("Socket is not connected, cannot emit event:", event, data);
    }
  }

  subscribe(eventType, handler) {
    if (this.socket) {
      this.socket.on(eventType, handler);
    }
  }

  unsubscribe(eventType, handler) {
    if (this.socket) {
      this.socket.off(eventType, handler);
    }
  }

  // Specific methods for different message types

  sendCodeUpdate(roomId, username, code) {
    this.emit("code_update", {
      roomId,
      username,
      code,
      timestamp: Date.now(),
    });
  }

  sendUserJoined(roomId, username) {
    this.emit("user_joined", {
      roomId,
      username,
      timestamp: Date.now(),
    });
  }

  sendUserLeft(roomId, username) {
    this.emit("user_left", {
      roomId,
      username,
      timestamp: Date.now(),
    });
  }

  sendExecutionRequest(roomId, username, code, language) {
    this.emit("execution_request", {
      roomId,
      username,
      code,
      language,
      timestamp: Date.now(),
    });
  }
}

export default new WebSocketService();
