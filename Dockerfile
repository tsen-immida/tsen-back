# Use the official Node.js runtime as base image (use slim instead of alpine for better Prisma compatibility)
FROM node:18-slim

# Install necessary packages including OpenSSL and curl
RUN apt-get update && apt-get install -y \
    openssl \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Copy prisma schema for client generation
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Generate Prisma client with explicit binary targets for multi-platform builds
RUN npx prisma generate --schema=./prisma/schema.prisma

# Copy source code
COPY src ./src/

# Set environment variable
ENV NODE_ENV=production

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:3000/v1/health || exit 1

# Start the application
CMD ["node", "src/app.js"]