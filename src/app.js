import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import database from "./plugins/database.js";
import healthRoutes from "./routes/health.js";
import {
  setupErrorHandlers,
  setupGracefulShutdown,
  getServerConfig,
  validateEnvironment,
  createCorsOriginHandler,
  getCorsCredentials,
} from "./shared/index.js";

// 환경 설정 검증
const envValidation = validateEnvironment();
if (!envValidation.isValid) {
  console.error("Environment validation failed:");
  envValidation.issues.forEach((issue) => console.error(`  - ${issue}`));
  process.exit(1);
}

const config = envValidation.config;

const app = Fastify({
  logger: true,
});

// Register CORS plugin
app.register(cors, {
  origin: createCorsOriginHandler(
    process.env.NODE_ENV,
    process.env.CORS_ORIGIN,
  ),
  credentials: getCorsCredentials(
    process.env.NODE_ENV,
    process.env.CORS_CREDENTIALS,
  ),
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS"],
});

// Register plugins
app.register(database);

// Routes registration
app.register(healthRoutes, { prefix: "/v1" });

// Setup error handlers
setupErrorHandlers(app);

// Setup graceful shutdown
setupGracefulShutdown(app);

const start = async () => {
  try {
    await app.listen({ port: config.port, host: config.host });
    console.log(`Server running on http://${config.host}:${config.port}`);
    console.log(`Environment: ${config.environment}`);
    console.log(`Health Check: http://${config.host}:${config.port}/v1/health`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
