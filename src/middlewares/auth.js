import { jwtService } from "../shared/services/jwtService.js";

// JWT 인증 미들웨어
export const authenticateToken = async (request, reply) => {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return reply.code(401).send({
        success: false,
        error: "Authorization header is required",
        code: "MISSING_AUTH_HEADER",
        message: "Please provide an Authorization header with a valid Bearer token",
        timestamp: new Date().toISOString(),
      });
    }

    const token = authHeader.split(" ")[1]; // "Bearer TOKEN" 형식
    if (!token) {
      return reply.code(401).send({
        success: false,
        error: "Access token is required",
        code: "MISSING_TOKEN",
        message: "Please provide a valid Bearer token in the Authorization header",
        timestamp: new Date().toISOString(),
      });
    }

    // JWT 토큰 검증
    const decoded = jwtService.verify(token);
    request.user = decoded; // request 객체에 사용자 정보 추가
  } catch (error) {
    return reply.code(401).send({
      success: false,
      error: "Invalid or expired token",
      code: "INVALID_TOKEN",
      message: "The provided token is invalid or has expired. Please login again.",
      timestamp: new Date().toISOString(),
    });
  }
};

// 선택적 인증 미들웨어 (토큰이 있으면 검증, 없어도 통과)
export const optionalAuth = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization;
    if (authHeader) {
      const token = authHeader.split(" ")[1];
      if (token) {
        const decoded = jwtService.verify(token);
        request.user = decoded;
      }
    }
    // 토큰이 없어도 계속 진행
  } catch (error) {
    // 토큰이 유효하지 않아도 계속 진행
    request.user = null;
  }
};
