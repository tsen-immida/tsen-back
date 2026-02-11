/**
 * 헬스 체크 서비스
 */

export class HealthService {
  constructor(fastify) {
    this.fastify = fastify;
  }

  /**
   * 기본 헬스 체크
   */
  async getHealth() {
    const dbHealth = this.fastify.prisma ? await this.fastify.dbHealthCheck(false) : { status: "not_configured" };

    return dbHealth;
  }

  /**
   * 상세 헬스 체크
   */
  async getDetailedHealth() {
    const dbHealth = this.fastify.prisma ? await this.fastify.dbHealthCheck(true) : { status: "not_configured" };

    return {
      dbHealth,
      version: "1.0.0",
      api: "Tournament System API",
    };
  }

  /**
   * API 정보
   */
  getApiInfo() {
    return {
      message: "Tournament System API",
      version: "1.0.0",
      endpoints: {
        health: "/v1/health",
        detailedHealth: "/v1/health/detailed",
      },
    };
  }
}

export default HealthService;
