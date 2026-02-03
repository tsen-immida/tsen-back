import fp from "fastify-plugin";
import { AppError } from "../errors/index.js";

async function errorHandler(fastify) {
  fastify.setErrorHandler((error, request, reply) => {
    // 운영 환경에서는 스택 트레이스를 로그에만 출력
    if (process.env.NODE_ENV !== "production") {
      fastify.log.error(error);
    } else {
      // 프로덕션에서는 민감한 정보 제외하고 로깅
      fastify.log.error({
        message: error.message,
        statusCode: error.statusCode,
        code: error.code,
        url: request.url,
        method: request.method,
      });
    }

    // 커스텀 에러인 경우
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        success: false,
        error: error.message,
        code: error.code,
        timestamp: new Date().toISOString(),
      });
    }

    // Fastify 내장 validation 에러
    if (error.validation) {
      return reply.code(400).send({
        success: false,
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        details: error.validation,
        timestamp: new Date().toISOString(),
      });
    }

    // JWT 에러
    if (
      error.code === "FAST_JWT_INVALID_SIGNATURE" ||
      error.code === "FAST_JWT_INVALID_TOKEN" ||
      error.code === "FAST_JWT_MALFORMED"
    ) {
      return reply.code(401).send({
        success: false,
        error: "Invalid or expired token",
        code: "INVALID_TOKEN",
        timestamp: new Date().toISOString(),
      });
    }

    // Prisma 에러
    if (error.code === "P2002") {
      // Unique constraint violation
      return reply.code(409).send({
        success: false,
        error: "Data already exists",
        code: "DUPLICATE_DATA",
        timestamp: new Date().toISOString(),
      });
    }

    // 기타 모든 에러 (500)
    return reply.code(500).send({
      success: false,
      error: process.env.NODE_ENV === "production" ? "Internal server error" : error.message,
      code: "INTERNAL_ERROR",
      timestamp: new Date().toISOString(),
    });
  });
}

export default fp(errorHandler, {
  name: "error-handler",
});
