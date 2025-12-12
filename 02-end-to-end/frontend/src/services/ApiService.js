// src/services/ApiService.js
import axios from "axios";

class ApiService {
  constructor() {
    this.baseURL = "http://localhost:3001/api";
    this.apiClient = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // 30 seconds timeout
    });
  }

  // Method to execute code via backend API
  async executeCode(code, language) {
    try {
      const response = await this.apiClient.post("/execute", {
        code,
        language,
      });
      return response.data;
    } catch (error) {
      console.error("Code execution error:", error);
      throw error;
    }
  }

  // Method to get supported languages
  async getSupportedLanguages() {
    try {
      const response = await this.apiClient.get("/languages");
      return response.data;
    } catch (error) {
      console.error("Error fetching supported languages:", error);
      throw error;
    }
  }

  // Method to create a new room
  async createRoom(roomId, userInfo) {
    try {
      const response = await this.apiClient.post("/rooms", {
        roomId,
        userInfo,
      });
      return response.data;
    } catch (error) {
      console.error("Error creating room:", error);
      throw error;
    }
  }

  // Method to get room info
  async getRoomInfo(roomId) {
    try {
      const response = await this.apiClient.get(`/rooms/${roomId}`);
      return response.data;
    } catch (error) {
      console.error("Error getting room info:", error);
      throw error;
    }
  }
}

export default new ApiService();
