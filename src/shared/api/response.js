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
