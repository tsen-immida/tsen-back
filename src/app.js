import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import fastifyIO from "fastify-socket.io";

import database from "#shared/plugins/database.js";
import socketServicePlugin from "#shared/plugins/socketService.js";
import errorHandler from "#shared/plugins/errorHandler.js";
import jwtServicePlugin from "#shared/plugins/jwtService.js";
import oauthPlugin from "#shared/plugins/oauth.js";

import { validateEnvironment } from "#shared/index.js";
import { corsConfig } from "#shared/config/cors.js";
import { loadSslCertificates } from "#shared/config/ssl.js";
import { getSwaggerConfig, getSwaggerUiConfig } from "#shared/config/swagger.js";
import { healthRoutes, authRoutes, oauthRoutes, gameRoutes, userRoutes, friendRoutes } from "#routes/index.js";
import { registerPongGameSocket } from "#modules/game/service/pongGameSocketHandler.js";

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
  https: loadSslCertificates(),
  // 응답 스키마 직렬화 비활성화 - DTO는 Swagger 문서용으로만 사용
  // 실제 응답은 response.js의 sendServiceResponse가 완전히 제어
  ajv: {
    customOptions: {
      removeAdditional: false, // 추가 필드를 제거하지 않음
      useDefaults: true,
    },
  },
});

// Register CORS plugin
app.register(cors, corsConfig);

// Register Swagger plugin (before other plugins)
app.register(swagger, getSwaggerConfig(config.port));

app.register(swaggerUi, getSwaggerUiConfig(config.port));

// Register plugins
app.register(jwt, {
  secret: process.env.JWT_SECRET || "your-secret-key-change-this-in-production",
});

app.register(jwtServicePlugin);
app.register(database);
app.register(errorHandler);
app.register(oauthPlugin);

await app.register(fastifyIO, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST"],
  },
});

app.register(socketServicePlugin);

// Routes registration
app.register(healthRoutes, { prefix: "/v1" });
app.register(authRoutes, { prefix: "/v1/auth" });
app.register(oauthRoutes, { prefix: "/v1/oauth" });
app.register(gameRoutes, { prefix: "/v1/game" });
app.register(userRoutes, { prefix: "/v1/user" });
app.register(friendRoutes, { prefix: "/v1/friend" });

const start = async () => {
  try {
    await app.listen({ port: config.port, host: config.host });

    // 출력용 호스트 (0.0.0.0일 때는 localhost로 표시)
    const displayHost = config.host === "0.0.0.0" ? "localhost" : config.host;

    await app.ready();
    // Prisma 인스턴스 주입
    registerPongGameSocket(app.io.of("/pong"), app.prisma);

    console.log(`HTTPS Server running on https://${displayHost}:${config.port}`);
    console.log(`Environment: ${config.environment}`);
    console.log(`API Documentation: https://${displayHost}:${config.port}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
