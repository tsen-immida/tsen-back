/**
 * 데이터베이스 정보 조회 유틸리티
 */

/**
 * MySQL 버전 정보 조회
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<string>} MySQL 버전
 */
async function getMySQLVersion(prisma) {
  try {
    const result = await prisma.$queryRaw`SELECT VERSION() as version`;
    return result[0]?.version || "Unknown";
  } catch (error) {
    return "Error retrieving version";
  }
}

/**
 * 현재 데이터베이스 이름 조회
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<string>} 데이터베이스 이름
 */
async function getDatabaseName(prisma) {
  try {
    const result = await prisma.$queryRaw`SELECT DATABASE() as db_name`;
    return result[0]?.db_name || "Unknown";
  } catch (error) {
    return "Error retrieving database name";
  }
}

/**
 * 서버 시간 조회
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<string>} 서버 시간
 */
async function getServerTime(prisma) {
  try {
    const result =
      await prisma.$queryRaw`SELECT CURRENT_TIMESTAMP as \`current_time\``;
    return result[0]?.current_time;
  } catch (error) {
    return new Date().toISOString(); // fallback to client time
  }
}

/**
 * 테이블 수 조회
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<number>} 테이블 수
 */
async function getTableCount(prisma) {
  try {
    const result = await prisma.$queryRaw`
      SELECT COUNT(*) as table_count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
    `;
    return Number(result[0]?.table_count) || 0;
  } catch (error) {
    return 0;
  }
}

/**
 * 데이터베이스 상세 정보 조회
 * @param {PrismaClient} prisma - Prisma 클라이언트 인스턴스
 * @returns {Promise<Object>} 데이터베이스 정보 객체
 */
export async function getDatabaseInfo(prisma) {
  const [version, database, serverTime, tableCount] = await Promise.all([
    getMySQLVersion(prisma),
    getDatabaseName(prisma),
    getServerTime(prisma),
    getTableCount(prisma),
  ]);

  return {
    status: "connected",
    version,
    database,
    serverTime,
    tableCount,
    timestamp: new Date().toISOString(),
  };
}
