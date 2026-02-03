import { gameController } from "../../src/modules/game/index.js";
import {
  createGameRoomSchema,
  gameRoomListSchema,
  gameRoomDetailSchema,
  joinGameRoomSchema,
  leaveGameRoomSchema,
  toggleReadySchema,
} from "../../src/modules/game/dto/game.dto.js";

// 테스트용 인증 미들웨어 (Fastify JWT 사용)
const testAuthenticate = async (request, reply) => {
  try {
    await request.jwtVerify();
    // JWT에서 사용자 정보 추출 및 설정
    if (request.user && (request.user.userId || request.user.id)) {
      const userId = request.user.userId || request.user.id;
      request.user = {
        ...request.user,
        userId: userId,
        id: userId,
      };
    } else {
      return reply.code(401).send({
        success: false,
        error: "Invalid JWT payload: missing userId",
      });
    }
  } catch (err) {
    return reply.code(401).send({
      success: false,
      error: "Authentication required",
      message: err.message,
    });
  }
};

export default async function testGameRoutes(fastify, options) {
  // 게임 룸 생성: POST /rooms
  fastify.post("/rooms", { schema: createGameRoomSchema, preHandler: testAuthenticate }, gameController.createGameRoom);

  // 게임 룸 목록 조회: GET /rooms
  fastify.get("/rooms", { schema: gameRoomListSchema }, gameController.getGameRoomList);

  // 게임 룸 상세 조회: GET /rooms/:roomId
  fastify.get("/rooms/:roomId", { schema: gameRoomDetailSchema }, gameController.getGameRoomDetail);

  // 게임 룸 참가: POST /rooms/:roomId/join
  fastify.post(
    "/rooms/:roomId/join",
    { schema: joinGameRoomSchema, preHandler: testAuthenticate },
    gameController.joinGameRoom,
  );

  // 게임 룸 나가기: POST /rooms/:roomId/leave
  fastify.post(
    "/rooms/:roomId/leave",
    { schema: leaveGameRoomSchema, preHandler: testAuthenticate },
    gameController.leaveGameRoom,
  );

  // 준비 상태 토글: POST /rooms/:roomId/ready
  fastify.post(
    "/rooms/:roomId/ready",
    { schema: toggleReadySchema, preHandler: testAuthenticate },
    gameController.toggleReady,
  );
}
