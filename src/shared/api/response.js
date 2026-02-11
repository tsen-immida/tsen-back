/**
 * 공통 API Response 유틸리티
 * 일관된 응답 형식과 에러 처리를 제공합니다.
 */

/**
 * 성공 응답 생성
 * @param {any} [data=null] - 응답 데이터
 * @param {string} [message="Success"] - 성공 메시지
 * @param {number} [statusCode=200] - HTTP 상태 코드
 * @returns {{success: boolean, statusCode: number, message: string, data: any, timestamp: string}} 성공 응답 객체
 */
export function createSuccessResponse(data = null, message = "Success", statusCode = 200) {
  return {
    success: true,
    statusCode,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
}

/**
 * 에러 응답 생성
 * @param {string} message - 에러 메시지
 * @param {number} statusCode - HTTP 상태 코드 (기본값: 500)
 * @param {string} errorCode - 에러 코드
 * @param {*} details - 추가 에러 정보
 * @returns {Object} 에러 응답 객체
 */
export function createErrorResponse(
  message = "Internal server error",
  statusCode = 500,
  errorCode = "INTERNAL_ERROR",
  details = null,
) {
  return {
    success: false,
    statusCode,
    message,
    error: errorCode,
    details,
    timestamp: new Date().toISOString(),
  };
}

/**
 * 헬스 체크 응답 생성
 * @param {Object} dbHealth - 데이터베이스 상태
 * @param {Object} additionalInfo - 추가 정보
 * @returns {Object} 헬스 체크 응답 객체
 */
export function createHealthResponse(dbHealth = { status: "not_configured" }, additionalInfo = {}) {
  return {
    success: true,
    statusCode: 200,
    message: "Health check completed",
    data: {
      status: "OK",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbHealth,
      environment: process.env.NODE_ENV || "development",
      ...additionalInfo,
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * 페이지네이션 응답 생성
 * @param {Array} data - 데이터 배열
 * @param {number} page - 현재 페이지
 * @param {number} limit - 페이지당 항목 수
 * @param {number} totalCount - 총 항목 수
 * @returns {Object} 페이지네이션 응답 객체
 */
export function createPaginationResponse(data, page, limit, totalCount) {
  // 입력값 검증
  if (!Array.isArray(data)) {
    throw new Error("Data must be an array");
  }

  if (typeof page !== "number" || page < 1) {
    throw new Error("Page must be a positive number");
  }

  if (typeof limit !== "number" || limit < 1) {
    throw new Error("Limit must be a positive number");
  }

  if (typeof totalCount !== "number" || totalCount < 0) {
    throw new Error("Total count must be a non-negative number");
  }

  const totalPages = Math.ceil(totalCount / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  return createSuccessResponse({
    items: data,
    pagination: {
      currentPage: page,
      totalPages,
      totalCount,
      limit,
      hasNext,
      hasPrev,
    },
  });
}

/**
 * 유효성 검증 에러 응답 생성
 * @param {Array} validationErrors - 유효성 검증 에러 배열
 * @returns {Object} 유효성 검증 에러 응답 객체
 */
export function createValidationErrorResponse(validationErrors) {
  return createErrorResponse("Validation failed", 400, "VALIDATION_ERROR", validationErrors);
}

/**
 * 404 Not Found 응답 생성
 * @param {string} resource - 찾을 수 없는 리소스명
 * @returns {Object} 404 에러 응답 객체
 */
export function createNotFoundResponse(resource = "Resource") {
  return createErrorResponse(`${resource} not found`, 404, "NOT_FOUND");
}

/**
 * 401 Unauthorized 응답 생성
 * @param {string} message - 인증 에러 메시지
 * @returns {Object} 401 에러 응답 객체
 */
export function createUnauthorizedResponse(message = "Unauthorized") {
  return createErrorResponse(message, 401, "UNAUTHORIZED");
}

/**
 * 403 Forbidden 응답 생성
 * @param {string} message - 권한 에러 메시지
 * @returns {Object} 403 에러 응답 객체
 */
export function createForbiddenResponse(message = "Forbidden") {
  return createErrorResponse(message, 403, "FORBIDDEN");
}

/**
 * 서비스 결과를 표준 응답 형식으로 변환하여 전송
 * 서비스에서 반환한 { success, data, message } 형식을 표준 응답 형식으로 변환합니다.
 * @param {Object} reply - Fastify reply 객체
 * @param {Object} result - 서비스 결과 객체 { success, data, message }
 * @param {number} [statusCode=200] - HTTP 상태 코드
 */
export function sendServiceResponse(reply, result, statusCode = 200) {
  const response = {
    success: result.success ?? true,
    statusCode,
    message: result.message || "Success",
    data: result.data ?? null,
    timestamp: new Date().toISOString(),
  };
  return reply.code(statusCode).send(response);
}

/**
 * Fastify reply 객체에 응답 전송
 * @param {Object} reply - Fastify reply 객체
 * @param {Object} response - 응답 객체
 */
export function sendResponse(reply, response) {
  return reply.code(response.statusCode || 200).send(response);
}
