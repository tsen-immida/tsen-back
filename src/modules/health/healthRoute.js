/**
 * 헬스 체크 및 기본 API 라우트
 */
import { HealthController } from "./controller/healthController.js";
import { healthSchema, detailedHealthSchema, rootSchema } from "./dto/health.dto.js";

export default async function healthRoutes(fastify, options) {
  const healthController = new HealthController(fastify);

  // Health check route
  fastify.get("/health", { schema: healthSchema }, (request, reply) => healthController.getHealth(request, reply));

  // Detailed health check route
  fastify.get("/health/detailed", { schema: detailedHealthSchema }, (request, reply) =>
    healthController.getDetailedHealth(request, reply),
  );

  // Root route
  fastify.get("/", { schema: rootSchema }, (request, reply) => healthController.getRoot(request, reply));
}
