import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { readFileSync } from "fs";
import { resolve } from "path";
import database from "./plugins/database.js";
import socketPlugin from "./plugins/socket.js";
import errorHandler from "./shared/plugins/errorHandler.js";
import jwtServicePlugin from "./shared/plugins/jwtService.js";

import {
  setupGracefulShutdown,
  getServerConfig,
  validateEnvironment,
  createCorsOriginHandler,
  getCorsCredentials,
} from "./shared/index.js";

import {
  healthRoutes,
  authRoutes,
  gameRoutes,
  userRoutes,
  friendRoutes,
} from "./routes/index.js";

// 환경 설정 검증
const envValidation = validateEnvironment();
if (!envValidation.isValid) {
  console.error("Environment validation failed:");
  envValidation.issues.forEach((issue) => console.error(`  - ${issue}`));
  process.exit(1);
}

const config = envValidation.config;

// HTTPS 설정 (필수)
let httpsOptions;
try {
  httpsOptions = {
    key: readFileSync(resolve(process.cwd(), "ssl/key.pem")),
    cert: readFileSync(resolve(process.cwd(), "ssl/cert.pem")),
  };
  console.log("SSL certificates loaded successfully");
} catch (error) {
  console.error(
    "SSL certificates are required for HTTPS server:",
    error.message,
  );
  process.exit(1);
}

const app = Fastify({
  logger: true,
  https: httpsOptions,
});

// Protocol 변수를 먼저 정의
// const protocol = httpsOptions ? "https" : "http";

// Register CORS plugin
app.register(cors, {
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
  ],
  preflightContinue: false,
  optionsSuccessStatus: 204,
});

// Register Swagger plugin (before other plugins)
app.register(swagger, {
  openapi: {
    openapi: "3.0.0",
    info: {
      title: "TSEN Tournament System API",
      description:
        "API documentation for Tournament System Backend with Fastify and MySQL",
      version: "1.0.0",
      contact: {
        name: "TSEN Team",
        // email: "dev@tsen.com",
      },
    },
    servers: [
      {
        url: `https://10.143.2.103:${process.env.PORT}`,
        description: "HTTPS Development server",
      },
      {
        url: `https://localhost:${process.env.PORT}`,
        description: "HTTPS Local server",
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
    supportedSubmitMethods: ["get", "post", "put", "delete", "patch"],
    requestInterceptor: (request) => {
      // HTTPS 요청을 위한 설정
      request.loadSpec = true;
      // 자체 서명 인증서 허용
      request.credentials = "include";
      return request;
    },
    responseInterceptor: (response) => {
      return response;
    },
  },
  uiHooks: {
    onRequest: function (request, reply, next) {
      // CORS 헤더 추가
      reply.header("Access-Control-Allow-Origin", "*");
      reply.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS, PATCH",
      );
      reply.header(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-Requested-With, Accept, Origin",
      );
      reply.header("Access-Control-Allow-Credentials", "true");
      next();
    },
    preHandler: function (request, reply, next) {
      next();
    },
  },
  staticCSP: false,
  transformSpecification: (swaggerObject, request, reply) => {
    // 동적으로 서버 URL 설정 - 현재 요청의 호스트 사용
    const protocol = "https";
    const host = request.headers.host || `localhost:${config.port}`;

    swaggerObject.servers = [
      {
        url: `${protocol}://${host}`,
        description: "Current Server",
      },
      {
        url: `https://localhost:${config.port}`,
        description: "HTTPS Local Server",
      },
      {
        url: `https://10.143.2.103:${config.port}`,
        description: "HTTPS Development Server",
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
app.register(socketPlugin);
app.register(errorHandler);

// Routes registration
app.register(healthRoutes, { prefix: "/v1" });
app.register(authRoutes, { prefix: "/v1/auth" });
app.register(gameRoutes, { prefix: "/v1/game" });
app.register(userRoutes, { prefix: "/v1/user" });

app.register(friendRoutes, { prefix: "/v1/friend" });

// Setup graceful shutdown
setupGracefulShutdown(app);

const start = async () => {
  try {
    await app.listen({ port: config.port, host: config.host });

    // 출력용 호스트 (0.0.0.0일 때는 localhost로 표시)
    const displayHost = config.host === "0.0.0.0" ? "localhost" : config.host;

    console.log(
      `HTTPS Server running on https://${displayHost}:${config.port}`,
    );
    console.log(`External access: https://10.143.2.103:${config.port}`);
    console.log(`Environment: ${config.environment}`);
    console.log(
      `Health Check: https://${displayHost}:${config.port}/v1/health`,
    );
    console.log(
      `API Documentation: https://${displayHost}:${config.port}/docs`,
    );
    console.log(`External Swagger: https://10.143.2.103:${config.port}/docs`);
    console.log(`WebSocket Game: wss://${displayHost}:${config.port}/ws`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
