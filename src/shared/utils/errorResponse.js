// 공통 에러 응답 헬퍼 함수
export const sendErrorResponse = (reply, statusCode, code, message, additionalData = {}) => {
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
