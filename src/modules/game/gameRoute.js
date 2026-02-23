import { gameController } from "#modules/game/index.js";
import {
  createGameRoomSchema,
  gameRoomListSchema,
  gameRoomDetailSchema,
  joinGameRoomSchema,
  leaveGameRoomSchema,
  toggleReadySchema,
  checkGameStartSchema,
  shuffleMatchesSchema,
  startTournamentSchema,
} from "#modules/game/dto/game.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function gameRoutes(fastify, options) {
  // 내가 참여 중인 활성 방 조회: GET /v1/game/me/active-room
  fastify.get(
    "/me/active-room",
    { preHandler: authenticateToken },
    gameController.getMyActiveRoom,
  );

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

  // 게임 시작 가능 여부 확인: GET /v1/game/rooms/:roomId/start-check
  fastify.get(
    "/rooms/:roomId/start-check",
    { schema: checkGameStartSchema, preHandler: authenticateToken },
    gameController.checkGameStart,
  );

  // 매칭 셔플: POST /v1/game/rooms/:roomId/shuffle
  fastify.post(
    "/rooms/:roomId/shuffle",
    { schema: shuffleMatchesSchema, preHandler: authenticateToken },
    gameController.shuffleMatches,
  );

  // 토너먼트 시작: POST /v1/game/rooms/:roomId/start
  fastify.post(
    "/rooms/:roomId/start",
    { schema: startTournamentSchema, preHandler: authenticateToken },
    gameController.startTournament,
  );

  // 게임 결과 저장: POST /v1/game/rooms/:roomId/result
  fastify.post(
    "/rooms/:roomId/result",
    { preHandler: authenticateToken },
    gameController.saveMatchResult,
  );
}
