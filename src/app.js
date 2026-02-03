import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import database from "./plugins/database.js";
// import websocket from "./plugins/websocket.js";
import errorHandler from "./shared/plugins/errorHandler.js";
import jwtServicePlugin from "./shared/plugins/jwtService.js";

import {
  setupGracefulShutdown,
  getServerConfig,
  validateEnvironment,
  createCorsOriginHandler,
  getCorsCredentials,
} from "./shared/index.js";

import { healthRoutes, authRoutes, gameRoutes, userRoutes } from "./routes/index.js";

// 환경 설정 검증
const envValidation = validateEnvironment();
if (!envValidation.isValid) {
  console.error("Environment validation failed:");
  envValidation.issues.forEach(issue => console.error(`  - ${issue}`));
  process.exit(1);
}

const config = envValidation.config;

const app = Fastify({
  logger: true,
});

// Register CORS plugin
app.register(cors, {
  origin: createCorsOriginHandler(process.env.NODE_ENV, process.env.CORS_ORIGIN),
  credentials: getCorsCredentials(process.env.NODE_ENV, process.env.CORS_CREDENTIALS),
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS"],
});

// Register plugins
app.register(jwt, {
  secret: process.env.JWT_SECRET || "your-secret-key-change-this-in-production",
});

app.register(jwtServicePlugin);
app.register(database);
// app.register(websocket);
app.register(errorHandler);

// Routes registration
app.register(healthRoutes, { prefix: "/v1" });
app.register(authRoutes, { prefix: "/v1/auth" });
app.register(gameRoutes, { prefix: "/v1/game" });
app.register(userRoutes, { prefix: "/v1/user" });

// Setup graceful shutdown
setupGracefulShutdown(app);

const start = async () => {
  try {
    await app.listen({ port: config.port, host: config.host });

    // 출력용 호스트 (0.0.0.0일 때는 localhost로 표시)
    const displayHost = config.host === "0.0.0.0" ? "localhost" : config.host;

    console.log(`Server running on http://${displayHost}:${config.port}`);
    console.log(`Environment: ${config.environment}`);
    console.log(`Health Check: http://${displayHost}:${config.port}/v1/health`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
