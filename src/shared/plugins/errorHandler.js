import fp from "fastify-plugin";
import {
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  TwoFactorRequiredError,
} from "../errors/index.js";
import {
  RoomNotFoundError,
  RoomIsFullError,
  RoomIsClosedError,
  WrongPasswordError,
  UserAlreadyInRoomError,
  PlayerNotInRoomError,
} from "../errors/gameErrors.js";

async function errorHandler(fastify) {
  // 에러 응답 생성 헬퍼 함수
  const sendErrorResponse = (reply, statusCode, message, code, additionalData = {}) => {
    const responseBody = {
      success: false,
      error: message,
      code: code,
      statusCode: statusCode,
      timestamp: new Date().toISOString(),
      ...additionalData,
    };
    return reply.code(statusCode).send(responseBody);
  };

  // 404 핸들러 추가
  fastify.setNotFoundHandler((request, reply) => {
    return sendErrorResponse(reply, 404, `Route ${request.method} ${request.url} not found`, "ROUTE_NOT_FOUND", {
      message: "The requested endpoint does not exist. Please check the URL and HTTP method.",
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
      return sendErrorResponse(reply, 404, error.message, error.code || "NOT_FOUND");
    }

    if (error instanceof RoomIsFullError || error instanceof WrongPasswordError || error instanceof ForbiddenError) {
      return sendErrorResponse(reply, 403, error.message, error.code || "FORBIDDEN");
    }

    if (error instanceof UnauthorizedError) {
      return sendErrorResponse(reply, 401, error.message, error.code || "UNAUTHORIZED");
    }

    // TwoFactorRequiredError 특별 처리 - 2FA가 필요한 경우는 에러가 아닌 정상적인 플로우
    if (error instanceof TwoFactorRequiredError) {
      const response = {
        success: false,
        requiresTwoFactor: true,
        tempToken: error.tempToken,
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
      };
      return reply.code(401).send(response);
    }

    // TwoFactorRequiredError나 기타 AuthError들 처리
    if (error instanceof AppError) {
      return sendErrorResponse(reply, error.statusCode, error.message, error.code);
    }

    // Fastify 내장 validation 에러
    if (error.validation) {
      return sendErrorResponse(reply, 400, "Validation failed", "VALIDATION_ERROR", { details: error.validation });
    }

    // Fastify 내장 에러들
    if (error.statusCode) {
      // 특정 상태 코드별 처리
      switch (error.statusCode) {
        case 400:
          return sendErrorResponse(reply, 400, error.message || "Bad Request", "BAD_REQUEST",
            error.data !== undefined ? { data: error.data } : {});
        case 404:
          return sendErrorResponse(reply, 404, `Route ${request.method} ${request.url} not found`, "ROUTE_NOT_FOUND", {
            message: "The requested endpoint does not exist. Please check the URL and HTTP method.",
          });
        case 405:
          return sendErrorResponse(
            reply,
            405,
            `Method ${request.method} not allowed for this route`,
            "METHOD_NOT_ALLOWED",
            {
              message: "Please check the API documentation for the correct HTTP method.",
            },
          );
        default:
          // 다른 HTTP 상태 코드들
          return sendErrorResponse(reply, error.statusCode, error.message, error.code || "HTTP_ERROR");
      }
    }

    // JWT 에러
    if (
      error.code === "FAST_JWT_INVALID_SIGNATURE" ||
      error.code === "FAST_JWT_INVALID_TOKEN" ||
      error.code === "FAST_JWT_MALFORMED"
    ) {
      return sendErrorResponse(reply, 401, "Invalid or expired token", "INVALID_TOKEN");
    }

    // Prisma 에러
    if (error.code === "P2002") {
      // Unique constraint violation
      return sendErrorResponse(reply, 409, "Data already exists", "DUPLICATE_DATA");
    }

    // 기타 모든 에러 (500)
    return sendErrorResponse(reply, 500, error.message || "Internal server error", error.code || "INTERNAL_ERROR");
  });
}

export default fp(errorHandler, {
  name: "error-handler",
});
