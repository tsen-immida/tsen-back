/**
 * 헬스 체크 컨트롤러
 */
import { createSuccessResponse, createErrorResponse, createHealthResponse, sendResponse } from "#shared/index.js";
import { HealthService } from "#modules/health/service/healthService.js";

export class HealthController {
  constructor(fastify) {
    this.healthService = new HealthService(fastify);
  }

  /**
   * 기본 헬스 체크
   */
  async getHealth(request, reply) {
    try {
      const dbHealth = await this.healthService.getHealth();
      const healthResponse = createHealthResponse(dbHealth);
      return sendResponse(reply, healthResponse);
    } catch (error) {
      const errorResponse = createErrorResponse("Health check failed", 500, "HEALTH_CHECK_ERROR", error.message);
      return sendResponse(reply, errorResponse);
    }
  }

  /**
   * 상세 헬스 체크
   */
  async getDetailedHealth(request, reply) {
    try {
      const { dbHealth, version, api } = await this.healthService.getDetailedHealth();
      const healthResponse = createHealthResponse(dbHealth, { version, api });
      return sendResponse(reply, healthResponse);
    } catch (error) {
      const errorResponse = createErrorResponse("Health check failed", 500, "HEALTH_CHECK_ERROR", error.message);
      return sendResponse(reply, errorResponse);
    }
  }

  /**
   * 루트 라우트 - API 정보
   */
  async getRoot(request, reply) {
    const apiInfo = this.healthService.getApiInfo();
    const response = createSuccessResponse(apiInfo);
    return sendResponse(reply, response);
  }
}

export default HealthController;
