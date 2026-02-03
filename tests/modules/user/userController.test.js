import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";
import { createTestApp, createTestUser, cleanupTestData } from "../../testUtils.js";

describe("User Controller", () => {
  let app;
  let testUser;
  let authToken;

  beforeEach(async () => {
    app = await createTestApp();
    const result = await createTestUser(app);
    testUser = result.user;
    authToken = result.token;
  });

  afterEach(async () => {
    await cleanupTestData(app.prisma);
    await app.close();
  });

  describe("GET /v1/users/:username/game-histories", () => {
    it("JWT 토큰이 있어야 게임 히스토리 조회가 가능하다", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/v1/users/${testUser.username}/game-histories`,
      });

      expect(response.statusCode).toBe(401);
    });

    it("유효한 JWT 토큰으로 사용자의 게임 히스토리를 조회할 수 있다", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/v1/users/${testUser.username}/game-histories`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveProperty("histories");
      expect(body.data).toHaveProperty("pagination");
      expect(Array.isArray(body.data.histories)).toBe(true);
    });

    it("존재하지 않는 사용자의 게임 히스토리 조회 시 404 에러가 발생한다", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/v1/users/nonexistentuser/game-histories",
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });

    it("페이지네이션 파라미터가 정상적으로 작동한다", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/v1/users/${testUser.username}/game-histories?page=1&limit=5`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.pagination.page).toBe(1);
      expect(body.data.pagination.limit).toBe(5);
    });
  });

  describe("GET /v1/users/:username/stats", () => {
    it("JWT 토큰이 있어야 사용자 통계 조회가 가능하다", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/v1/users/${testUser.username}/stats`,
      });

      expect(response.statusCode).toBe(401);
    });

    it("유효한 JWT 토큰으로 사용자 통계를 조회할 수 있다", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/v1/users/${testUser.username}/stats`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveProperty("user");
      expect(body.data).toHaveProperty("stats");
      expect(body.data.user.username).toBe(testUser.username);
    });

    it("존재하지 않는 사용자의 통계 조회 시 404 에러가 발생한다", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/v1/users/nonexistentuser/stats",
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });
});
