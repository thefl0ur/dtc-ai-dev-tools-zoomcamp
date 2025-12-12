FROM node:22-alpine

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

WORKDIR /app

# Copy package files and install root dependencies
COPY package*.json ./
RUN npm install --only=production

# Copy and setup backend
COPY backend/package*.json ./backend/
COPY backend/ ./backend/
RUN cd backend && npm install --only=production

# Copy and setup frontend
COPY frontend/package*.json ./frontend/
COPY frontend/ ./frontend/

# Build frontend (this will install frontend dependencies too)
RUN cd frontend && npm run build

# Install serve globally to serve the built frontend
RUN npm install -g serve

EXPOSE 3001

# Use node user that already exists in the node alpine image
USER node

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init"]

# Start both servers using concurrently
CMD ["npm", "run", "start"]
