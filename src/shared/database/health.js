/**
 * 데이터베이스 헬스 체크 통합 모듈
 */
import {
  checkDatabaseConnection,
  checkConnectionWithTiming,
} from "./connection.js";
import { getDatabaseInfo } from "./info.js";

/**
 * 기본 데이터베이스 헬스 체크
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<Object>} 헬스 체크 결과
 */
export async function performHealthCheck(prisma) {
  return await checkConnectionWithTiming(prisma);
}

/**
 * 상세한 데이터베이스 헬스 체크
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<Object>} 상세 헬스 체크 결과
 */
export async function performDetailedHealthCheck(prisma) {
  try {
    // 기본 연결 체크
    const connectionCheck = await checkConnectionWithTiming(prisma);

    if (connectionCheck.status !== "connected") {
      return connectionCheck;
    }

    // 상세 정보 조회
    const dbInfo = await getDatabaseInfo(prisma);

    return {
      ...connectionCheck,
      info: dbInfo,
    };
  } catch (error) {
    return {
      status: "error",
      timestamp: new Date().toISOString(),
      message: "Health check failed",
      error: error.message,
      responseTime: 0,
    };
  }
}

// 하위 호환성을 위한 re-export
export { checkDatabaseConnection } from "./connection.js";
