/**
 * Fastify 에러 핸들러 설정
 */
import { createErrorResponse, sendResponse } from "../index.js";

/**
 * 글로벌 에러 핸들러 설정
 * @param {FastifyInstance} app - Fastify 인스턴스
 */
export function setupErrorHandlers(app) {
  // 에러 핸들러
  app.setErrorHandler((error, request, reply) => {
    app.log.error(error);

    if (error.statusCode) {
      const errorResponse = createErrorResponse(
        error.message,
        error.statusCode,
        error.code || "UNKNOWN_ERROR",
      );
      return sendResponse(reply, errorResponse);
    } else {
      const errorResponse = createErrorResponse(
        "Internal server error",
        500,
        "INTERNAL_ERROR",
      );
      return sendResponse(reply, errorResponse);
    }
  });

  // 404 핸들러
  app.setNotFoundHandler((request, reply) => {
    const notFoundResponse = createErrorResponse(
      "Route not found",
      404,
      "NOT_FOUND",
    );
    return sendResponse(reply, notFoundResponse);
  });
}

/**
 * 그레이스풀 셧다운 핸들러 설정
 * @param {FastifyInstance} app - Fastify 인스턴스
 */
export function setupGracefulShutdown(app) {
  // SIGINT 핸들러 (Ctrl+C)
  process.on("SIGINT", async () => {
    app.log.info("Received SIGINT, shutting down gracefully...");
    try {
      await app.close();
      process.exit(0);
    } catch (err) {
      app.log.error("Error during shutdown:", err);
      process.exit(1);
    }
  });

  // SIGTERM 핸들러
  process.on("SIGTERM", async () => {
    app.log.info("Received SIGTERM, shutting down gracefully...");
    try {
      await app.close();
      process.exit(0);
    } catch (err) {
      app.log.error("Error during shutdown:", err);
      process.exit(1);
    }
  });
}
