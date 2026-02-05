import { jwtService } from "../shared/services/jwtService.js";
import { sendErrorResponse } from "../shared/utils/errorResponse.js";

// JWT 인증 미들웨어
export const authenticateToken = async (request, reply) => {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return sendErrorResponse(reply, 401, "MISSING_AUTH_HEADER", "Authorization header is required");
    }

    const token = authHeader.split(" ")[1]; // "Bearer TOKEN" 형식
    if (!token) {
      return sendErrorResponse(reply, 401, "MISSING_TOKEN", "Access token is required");
    }

    // JWT 토큰 검증
    const decoded = jwtService.verify(token);
    request.user = decoded; // request 객체에 사용자 정보 추가
  } catch (error) {
    return sendErrorResponse(reply, 401, "INVALID_TOKEN", "Invalid or expired token");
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
