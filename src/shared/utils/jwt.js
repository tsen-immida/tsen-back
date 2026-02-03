import { getServerConfig } from "../config/server.js";

const config = getServerConfig();

// JWT 관련 유틸리티 함수들
export const generateTokenPayload = user => {
  return {
    userId: user.id,
    email: user.email,
    username: user.username,
    nickname: user.nickname,
    iat: Math.floor(Date.now() / 1000), // issued at
  };
};

export const generateRefreshTokenPayload = userId => {
  return {
    userId,
    type: "refresh",
    iat: Math.floor(Date.now() / 1000),
  };
};

// 토큰 응답 포맷
export const formatTokenResponse = (accessToken, refreshToken, user) => {
  // JWT_ACCESS_EXPIRES_IN을 초단위로 변환 (예: "1h" -> 3600)
  const parseExpiresIn = timeStr => {
    const match = timeStr.match(/^(\d+)([smhd])$/);
    if (!match) return 3600; // 기본값: 1시간

    const [, num, unit] = match;
    const value = parseInt(num);

    switch (unit) {
      case "s":
        return value;
      case "m":
        return value * 60;
      case "h":
        return value * 60 * 60;
      case "d":
        return value * 60 * 60 * 24;
      default:
        return 3600;
    }
  };

  return {
    success: true,
    data: {
      accessToken,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: parseExpiresIn(config.jwt.accessExpiresIn),
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        nickname: user.nickname,
      },
    },
  };
};
