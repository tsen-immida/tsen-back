import fp from "fastify-plugin";
import { AppError, NotFoundError, ValidationError, UnauthorizedError, ForbiddenError } from "../errors/index.js";
import {
  RoomNotFoundError,
  RoomIsFullError,
  RoomAlreadyJoinedError,
  RoomNotJoinedError,
  WrongPasswordError,
  RoomClosedError,
  PlayerNotInRoomError,
} from "../errors/gameErrors.js";

async function errorHandler(fastify) {
  // 404 핸들러 추가
  fastify.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      success: false,
      error: `Route ${request.method} ${request.url} not found`,
      code: "ROUTE_NOT_FOUND",
      message: "The requested endpoint does not exist. Please check the URL and HTTP method.",
      timestamp: new Date().toISOString(),
    });
  });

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

    // 이미 응답이 보내진 경우 추가 처리 하지 않음
    if (reply.sent) {
      return;
    }

    // 게임 에러들을 특정 상태 코드로 매핑
    if (error instanceof RoomNotFoundError || error instanceof NotFoundError || error instanceof PlayerNotInRoomError) {
      return reply.code(404).send({
        success: false,
        error: error.message,
        code: error.code || "NOT_FOUND",
        timestamp: new Date().toISOString(),
      });
    }

    if (error instanceof WrongPasswordError || error instanceof ForbiddenError) {
      return reply.code(403).send({
        success: false,
        error: error.message,
        code: error.code || "FORBIDDEN",
        timestamp: new Date().toISOString(),
      });
    }

    if (error instanceof UnauthorizedError) {
      return reply.code(401).send({
        success: false,
        error: error.message,
        code: error.code || "UNAUTHORIZED",
        timestamp: new Date().toISOString(),
      });
    }

    if (
      error instanceof RoomIsFullError ||
      error instanceof RoomAlreadyJoinedError ||
      error instanceof RoomNotJoinedError ||
      error instanceof RoomClosedError
    ) {
      return reply.code(400).send({
        success: false,
        error: error.message,
        code: error.code || "BAD_REQUEST",
        timestamp: new Date().toISOString(),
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

    // Fastify 내장 에러들
    if (error.statusCode) {
      // 특정 상태 코드별 처리
      switch (error.statusCode) {
        case 400:
          return reply.code(400).send({
            success: false,
            error: error.message || "Bad Request",
            code: "BAD_REQUEST",
            timestamp: new Date().toISOString(),
          });
        case 404:
          return reply.code(404).send({
            success: false,
            error: `Route ${request.method} ${request.url} not found`,
            code: "ROUTE_NOT_FOUND",
            message: "The requested endpoint does not exist. Please check the URL and HTTP method.",
            timestamp: new Date().toISOString(),
          });
        case 405:
          return reply.code(405).send({
            success: false,
            error: `Method ${request.method} not allowed for this route`,
            code: "METHOD_NOT_ALLOWED",
            message: "Please check the API documentation for the correct HTTP method.",
            timestamp: new Date().toISOString(),
          });
        default:
          // 다른 HTTP 상태 코드들
          return reply.code(error.statusCode).send({
            success: false,
            error: error.message,
            code: error.code || "HTTP_ERROR",
            timestamp: new Date().toISOString(),
          });
      }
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
      error: error.message || "Internal server error",
      code: error.code || "INTERNAL_ERROR",
      timestamp: new Date().toISOString(),
    });
  });
}

export default fp(errorHandler, {
  name: "error-handler",
});
