import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { readFileSync } from "fs";
import { resolve } from "path";
import database from "./plugins/database.js";
import websocket from "./plugins/socket.js";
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

// HTTPS 설정 (개발 환경에서 SSL 인증서 사용)
let httpsOptions = {};
try {
  if (config.environment === "local" || config.environment === "development") {
    httpsOptions = {
      key: readFileSync(resolve(process.cwd(), "ssl/key.pem")),
      cert: readFileSync(resolve(process.cwd(), "ssl/cert.pem")),
    };
  }
} catch (error) {
  console.warn("SSL certificates not found, running HTTP server");
  httpsOptions = null;
}

const app = Fastify({
  logger: true,
  https: httpsOptions,
});

// Register CORS plugin
app.register(cors, {
  origin: createCorsOriginHandler(process.env.NODE_ENV, process.env.CORS_ORIGIN),
  credentials: getCorsCredentials(process.env.NODE_ENV, process.env.CORS_CREDENTIALS),
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
  preflightContinue: false,
  optionsSuccessStatus: 204,
});

// Register Swagger plugin (before other plugins)
app.register(swagger, {
  openapi: {
    openapi: "3.0.0",
    info: {
      title: "TSEN Tournament System API",
      description: "API documentation for Tournament System Backend with Fastify and MySQL",
      version: "1.0.0",
      contact: {
        name: "TSEN Team",
        // email: "dev@tsen.com",
      },
    },
    servers: [
      {
        url: `${httpsOptions ? "https" : "http"}://10.143.2.103:${process.env.PORT}`,
        description: httpsOptions ? "HTTPS Development server" : "HTTP Development server",
      },
      {
        url: `${httpsOptions ? "https" : "http"}://localhost:${process.env.PORT}`,
        description: httpsOptions ? "HTTPS Local server" : "HTTP Local server",
      },
    ],
    tags: [
      { name: "Health", description: "Health check endpoints" },
      { name: "Auth", description: "Authentication endpoints" },
      { name: "User", description: "User management endpoints" },
      { name: "Game", description: "Game and tournament endpoints" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
});

app.register(swaggerUi, {
  routePrefix: "/docs",
  uiConfig: {
    docExpansion: "list",
    deepLinking: false,
    displayOperationId: false,
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 1,
    defaultModelRendering: "example",
    displayRequestDuration: true,
    tryItOutEnabled: true,
    requestInterceptor: request => {
      // HTTPS 요청을 위한 설정
      request.loadSpec = true;
      return request;
    },
  },
  uiHooks: {
    onRequest: function (request, reply, next) {
      // CORS 헤더 추가
      reply.header("Access-Control-Allow-Origin", "*");
      reply.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      reply.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
      next();
    },
    preHandler: function (request, reply, next) {
      next();
    },
  },
  staticCSP: false, // CSP 비활성화로 더 유연하게
  transformSpecification: (swaggerObject, request, reply) => {
    // 동적으로 서버 URL 설정
    swaggerObject.servers = [
      {
        url: `${httpsOptions ? "https" : "http"}://localhost:${process.env.PORT}`,
        description: "Local Development Server",
      },
      {
        url: `${httpsOptions ? "https" : "http"}://10.143.2.103:${process.env.PORT}`,
        description: "External Development Server",
      },
    ];
    return swaggerObject;
  },
  transformSpecificationClone: true,
});

// Register plugins
app.register(jwt, {
  secret: process.env.JWT_SECRET || "your-secret-key-change-this-in-production",
});

app.register(jwtServicePlugin);
app.register(database);
app.register(websocket);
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
    const protocol = httpsOptions ? "https" : "http";

    console.log(`Server running on ${protocol}://${displayHost}:${config.port}`);
    console.log(`External access: ${protocol}://10.143.2.103:${config.port}`);
    console.log(`Environment: ${config.environment}`);
    console.log(`Health Check: ${protocol}://${displayHost}:${config.port}/v1/health`);
    console.log(`API Documentation: ${protocol}://${displayHost}:${config.port}/docs`);
    console.log(`External Swagger: ${protocol}://10.143.2.103:${config.port}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
