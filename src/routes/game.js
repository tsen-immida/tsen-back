import { gameController } from "../modules/game/index.js";
import {
  createGameRoomSchema,
  gameRoomListSchema,
  gameRoomDetailSchema,
  joinGameRoomSchema,
  leaveGameRoomSchema,
  toggleReadySchema,
} from "../modules/game/dto/game.dto.js";
import { authenticateToken } from "../middlewares/auth.js";

export default async function gameRoutes(fastify, options) {
  // 게임 룸 생성: POST /v1/game/rooms
  fastify.post(
    "/rooms",
    { schema: createGameRoomSchema, preHandler: authenticateToken },
    gameController.createGameRoom,
  );

  // 게임 룸 목록 조회: GET /v1/game/rooms
  fastify.get("/rooms", { schema: gameRoomListSchema }, gameController.getGameRoomList);

  // 게임 룸 상세 조회: GET /v1/game/rooms/:roomId
  fastify.get("/rooms/:roomId", { schema: gameRoomDetailSchema }, gameController.getGameRoomDetail);

  // 게임 룸 참가: POST /v1/game/rooms/:roomId/join
  fastify.post(
    "/rooms/:roomId/join",
    { schema: joinGameRoomSchema, preHandler: authenticateToken },
    gameController.joinGameRoom,
  );

  // 게임 룸 나가기: POST /v1/game/rooms/:roomId/leave
  fastify.post(
    "/rooms/:roomId/leave",
    { schema: leaveGameRoomSchema, preHandler: authenticateToken },
    gameController.leaveGameRoom,
  );

  // 준비 상태 토글: POST /v1/game/rooms/:roomId/ready
  fastify.post(
    "/rooms/:roomId/ready",
    { schema: toggleReadySchema, preHandler: authenticateToken },
    gameController.toggleReady,
  );
}
