/**
 * Shared 모듈의 통합 export 파일
 * 모든 shared 유틸리티를 한 곳에서 import할 수 있도록 합니다.
 */

// API 관련
export * from "./api/response.js";
export * from "./api/error-handlers.js";

// CORS 관련
export * from "./cors.js";

// 데이터베이스 관련
export * from "./database/health.js";
export * from "./database/connection.js";
export * from "./database/info.js";

// 설정 관련
export * from "./config/server.js";

// 유틸리티
export * from "./utils/common.js";

// 기본 export들 (하위 호환성)
export {
  createSuccessResponse,
  createErrorResponse,
  createHealthResponse,
  sendResponse,
} from "./api/response.js";

export {
  performHealthCheck,
  performDetailedHealthCheck,
  checkDatabaseConnection,
} from "./database/health.js";

export {
  validateEnvironmentVariables,
  getCurrentTimestamp,
} from "./utils/common.js";

export {
  setupErrorHandlers,
  setupGracefulShutdown,
} from "./api/error-handlers.js";

export { getServerConfig, validateEnvironment } from "./config/server.js";
