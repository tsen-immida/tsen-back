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
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);

    // Get allowed origins from environment variables
    const corsOrigin = process.env.CORS_ORIGIN;
    const allowedOrigins = corsOrigin
      ? corsOrigin.split(",").map((url) => url.trim())
      : [];

    // In development, add common development origins if not explicitly set
    if (process.env.NODE_ENV !== "production" && allowedOrigins.length === 0) {
      allowedOrigins.push(
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:5173", // Vite default
        "http://localhost:4173", // Vite preview
        "http://localhost:8080", // Vue CLI default
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:5173",
      );
    }

    // Check if origin is allowed
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow all origins in development when no CORS_ORIGIN is set
    if (process.env.NODE_ENV !== "production" && !corsOrigin) {
      return callback(null, true);
    }

    // Log rejected origins in development for debugging
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `CORS: Origin '${origin}' not in allowed list:`,
        allowedOrigins,
      );
    }

    callback(new Error("Not allowed by CORS"));
  },
  credentials:
    process.env.CORS_CREDENTIALS === "true" ||
    process.env.NODE_ENV !== "production",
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
