# ==========================================
# Stage 1: Build the React Frontend
# ==========================================
FROM node:18-alpine AS frontend-builder
WORKDIR /app/frontend

# Copy frontend packages and install dependencies
COPY frontend/package*.json ./
RUN npm ci

# Copy frontend source files and build
COPY frontend/ ./
RUN npm run build

# ==========================================
# Stage 2: Create the production server image
# ==========================================
FROM node:18-alpine AS runner
WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV PORT=5000

# Copy root configurations
COPY package*.json ./

# Copy backend configurations and install dependencies
COPY backend/package*.json ./backend/
RUN npm ci --prefix backend --only=production

# Copy backend source files
COPY backend/src/ ./backend/src/

# Create uploads directory for document intake
RUN mkdir -p /app/backend/uploads

# Copy built frontend assets from Stage 1
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose production port
EXPOSE 5000

# Start backend server
CMD ["node", "backend/src/server.js"]
