# Coding Interview Platform - Docker Setup

This containerized application includes both the frontend (React/Vite) and backend (Express.js) services.

## Docker Commands

### Build the Docker Image
```bash
docker build -t coding-interview-platform .
```

### Run the Docker Container
```bash
docker run -p 3001:3001 coding-interview-platform
```

### Run with Custom Port
```bash
docker run -p 8080:3001 coding-interview-platform
```

### Run in Background
```bash
docker run -d -p 3001:3001 --name coding-platform coding-interview-platform
```

### View Container Logs
```bash
docker logs coding-platform
```

### Stop the Container
```bash
docker stop coding-platform
```

## Application Access

- **Backend API**: `http://localhost:3001/api`
- **Frontend UI**: `http://localhost:3001`
- **WebSocket**: `ws://localhost:3001`

## Features

- Real-time collaborative code editor
- Syntax highlighting for multiple languages
- Secure code execution in browser via WebAssembly (JavaScript, Python)
- Room-based collaboration with shareable links
- Multi-language support (JavaScript, Python, with potential for Java/C++ via server)

## Architecture

- **Frontend**: React/Vite application built and served via `serve`
- **Backend**: Express.js server with Socket.IO for real-time communication
- **Execution**: JavaScript and Python execute in browser via WebAssembly for security
- **Communication**: REST API and WebSocket connections