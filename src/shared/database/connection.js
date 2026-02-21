/**
 * 데이터베이스 기본 연결 체크
 */

/**
 * 데이터베이스 연결 상태 확인
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<Object>} 연결 상태 객체
 */
export async function checkDatabaseConnection(prisma) {
  try {
    await prisma.$queryRaw`SELECT 1 as status`;

    return {
      status: "connected",
      timestamp: new Date().toISOString(),
      message: "Database connection is healthy",
    };
  } catch (error) {
    return {
      status: "disconnected",
      timestamp: new Date().toISOString(),
      message: "Database connection failed",
      error: error.message,
    };
  }
}

/**
 * 응답 시간을 포함한 연결 체크
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<Object>} 연결 상태 및 응답 시간
 */
export async function checkConnectionWithTiming(prisma) {
  const startTime = Date.now();
  const result = await checkDatabaseConnection(prisma);

  return {
    ...result,
    responseTime: Date.now() - startTime,
  };
}
