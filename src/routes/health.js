/**
 * 헬스 체크 및 기본 API 라우트
 */
import { createSuccessResponse, createErrorResponse, createHealthResponse, sendResponse } from "../shared/index.js";

export default async function healthRoutes(fastify, options) {
  // Health check route
  fastify.get(
    "/health",
    {
      schema: {
        description: "Health check endpoint",
        tags: ["Health"],
        response: {
          200: {
            description: "Health check successful",
            type: "object",
            properties: {
              success: { type: "boolean" },
              statusCode: { type: "number" },
              message: { type: "string" },
              data: {
                type: "object",
                properties: {
                  status: { type: "string" },
                  timestamp: { type: "string", format: "date-time" },
                  uptime: { type: "number" },
                  database: {
                    type: "object",
                    properties: {
                      status: { type: "string" },
                      timestamp: { type: "string", format: "date-time" },
                      message: { type: "string" },
                      responseTime: { type: "number" },
                    },
                  },
                  environment: { type: "string" },
                },
              },
              timestamp: { type: "string", format: "date-time" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        // Use plugin decorator for consistency
        const dbHealth = fastify.prisma ? await fastify.dbHealthCheck(false) : { status: "not_configured" };

        const healthResponse = createHealthResponse(dbHealth);
        return sendResponse(reply, healthResponse);
      } catch (error) {
        const errorResponse = createErrorResponse("Health check failed", 500, "HEALTH_CHECK_ERROR", error.message);
        return sendResponse(reply, errorResponse);
      }
    },
  );

  // Detailed health check route
  fastify.get("/health/detailed", async (request, reply) => {
    try {
      const dbHealth = fastify.prisma ? await fastify.dbHealthCheck(true) : { status: "not_configured" };

      const healthResponse = createHealthResponse(dbHealth, {
        version: "1.0.0",
        api: "Tournament System API",
      });
      return sendResponse(reply, healthResponse);
    } catch (error) {
      const errorResponse = createErrorResponse("Health check failed", 500, "HEALTH_CHECK_ERROR", error.message);
      return sendResponse(reply, errorResponse);
    }
  });

  // Root route
  fastify.get("/", async (request, reply) => {
    const response = createSuccessResponse({
      message: "Tournament System API",
      version: "1.0.0",
      endpoints: {
        health: "/v1/health",
        detailedHealth: "/v1/health/detailed",
      },
    });
    return sendResponse(reply, response);
  });
}
