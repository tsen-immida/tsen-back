/**
 * 서버 설정 관리
 */

/**
 * 서버 설정 가져오기
 * @returns {Object} 서버 설정 객체
 */
export function getServerConfig() {
  const {
    HOST = "0.0.0.0",
    PORT = "3000",
    NODE_ENV = "development",
    JWT_ACCESS_EXPIRES_IN = "1h",
    JWT_REFRESH_EXPIRES_IN = "7d",
  } = process.env;

  return {
    host: HOST,
    port: parseInt(PORT, 10),
    environment: NODE_ENV,
    isDevelopment: NODE_ENV === "development",
    isProduction: NODE_ENV === "production",
    isLocal: NODE_ENV === "local",
    jwt: {
      accessExpiresIn: JWT_ACCESS_EXPIRES_IN,
      refreshExpiresIn: JWT_REFRESH_EXPIRES_IN,
    },
  };
}

/**
 * 필수 환경 변수 검증
 * @returns {Object} 검증 결과
 */
export function validateEnvironment() {
  const config = getServerConfig();
  const issues = [];

  if (isNaN(config.port) || config.port < 1 || config.port > 65535) {
    issues.push("PORT must be a valid port number (1-65535)");
  }

  if (!["development", "production", "local"].includes(config.environment)) {
    issues.push("NODE_ENV must be one of: development, production, local");
  }

  // CORS 설정 검증 (프로덕션 환경에서)
  if (config.environment === "production") {
    const corsOrigin = process.env.CORS_ORIGIN;
    if (!corsOrigin || corsOrigin.trim() === "") {
      issues.push("CORS_ORIGIN must be set in production environment");
    } else {
      // CORS_ORIGIN이 올바른 URL 형식인지 검증
      try {
        corsOrigin.split(",").forEach(origin => {
          const trimmed = origin.trim();
          if (trimmed && !trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            issues.push(`Invalid CORS origin format: ${trimmed}. Must start with http:// or https://`);
          }
        });
      } catch (error) {
        issues.push("CORS_ORIGIN format is invalid");
      }
    }
  }

  return {
    isValid: issues.length === 0,
    issues,
    config,
  };
}
