import { userController } from "#modules/user/index.js";
import { getGameHistoriesRequestSchema, getUserStatsRequestSchema } from "#modules/user/dto/user.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function userRoutes(fastify, options) {
  // 사용자의 게임 히스토리 리스트 조회: GET /v1/users/:username/game-histories
  //   fastify.get(
  //     "/:username/game-histories",
  //     { schema: getGameHistoriesRequestSchema, preHandler: authenticateToken },
  //     userController.getGameHistories,
  //   );

  fastify.get("/:username/game-histories", { schema: getGameHistoriesRequestSchema }, userController.getGameHistories);

  // 사용자 통계 조회: GET /v1/users/:username/stats
  fastify.get(
    "/:username/stats",
    { schema: getUserStatsRequestSchema, preHandler: authenticateToken },
    userController.getUserStats,
  );
}
