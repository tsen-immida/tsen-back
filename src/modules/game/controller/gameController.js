import * as roomService from "#modules/game/service/roomService.js";
import * as playerService from "#modules/game/service/playerService.js";
import * as tournamentService from "#modules/game/service/tournamentService.js";
import { getWebSocketEventService } from "#modules/game/service/websocketEventService.js";
import { sendServiceResponse, createErrorResponse, sendResponse } from "#shared/index.js";

/**
 * 내가 현재 참여 중인 활성 방 조회
 */
export const getMyActiveRoom = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const activePlayer = await request.server.prisma.player.findFirst({
      where: {
        userId,
        room: { status: { in: ["WAITING", "IN_PROGRESS"] } },
      },
      select: { roomId: true },
    });
    return reply.send({
      success: true,
      data: { roomId: activePlayer?.roomId || null },
    });
  } catch (error) {
    return reply.send({ success: true, data: { roomId: null } });
  }
};

/**
 * 게임 룸 생성
 */
export const createGameRoom = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const result = await roomService.createGameRoom(userId, request.body, request.server.prisma);

    // WebSocket으로 새 룸 생성 알림
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      await wsService.notifyRoomCreated(result.data.room, request.log.error);
      // 방 목록 갱신 브로드캐스트
      const roomListResult = await roomService.getGameRoomList({}, request.server.prisma);
      if (wsService.socketService) {
        wsService.socketService.broadcast("room:list", roomListResult.data.rooms);
      }
    }

    return sendServiceResponse(reply, result, 201);
  } catch (error) {
    request.log.error(`Failed to create game room: ${error.message}`);
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 룸 목록 조회
 */
export const getGameRoomList = async (request, reply) => {
  try {
    const result = await roomService.getGameRoomList(request.query, request.server.prisma);
    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 룸 상세 조회
 */
export const getGameRoomDetail = async (request, reply) => {
  try {
    const { roomId } = request.params;
    const result = await roomService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 룸 참가
 */
export const joinGameRoom = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const roomIdNum = parseInt(roomId);

    if (!roomIdNum || isNaN(roomIdNum)) {
      return sendResponse(reply, createErrorResponse("Invalid room ID", 400, "INVALID_ROOM_ID"));
    }

    const result = await playerService.joinGameRoom(userId, roomIdNum, request.body, request.server.prisma);

    // API 응답을 먼저 전송
    const response = sendServiceResponse(reply, result, 200);

    // WebSocket으로 플레이어 참가 알림 (API 응답 후에 실행하여 순서 보장)
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      setTimeout(async () => {
        try {
          // 업데이트된 룸 정보를 가져와서 중복 쿼리 방지
          const roomDetail = await roomService.getGameRoomDetail(roomIdNum, request.server.prisma);
          wsService.notifyPlayerJoined(roomIdNum, userId, roomDetail.data.room, request.log.error);
        } catch (wsError) {
          request.log.error("WebSocket broadcast failed:", wsError);
        }
      }, 100);
    }

    return response;
  } catch (error) {
    request.log.error(`Failed to join game room ${request.params.roomId}: ${error.message}`);
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 룸 나가기
 */
export const leaveGameRoom = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const result = await playerService.leaveGameRoom(userId, parseInt(roomId), request.server.prisma);

    // WebSocket으로 플레이어 나감 알림
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      setTimeout(async () => {
        try {
          const roomDetail = await roomService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
          wsService.notifyPlayerLeft(parseInt(roomId), userId, roomDetail.data.room, request.log.error);
        } catch (roomError) {
          // 룸이 삭제된 경우 (호스트가 마지막으로 나간 경우)
          wsService.notifyRoomDeleted(parseInt(roomId), request.log.error);
        }
      }, 100);
    }

    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 준비 상태 토글
 */
export const toggleReady = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const result = await playerService.toggleReady(userId, parseInt(roomId), request.server.prisma);

    // WebSocket으로 준비 상태 변경 알림 (비동기로 처리하되 응답은 즉시)
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      setTimeout(async () => {
        try {
          const roomDetail = await roomService.getGameRoomDetail(parseInt(roomId), request.server.prisma);

          wsService.notifyReadyChanged(
            parseInt(roomId),
            userId,
            result.data.isReady,
            roomDetail.data.room,
            request.log.error,
          );

          // 게임 시작 가능 여부 확인
          const gameStartCheck = await tournamentService.checkGameStartReady(parseInt(roomId), request.server.prisma);
          if (gameStartCheck.data.canStart) {
            // 모든 플레이어가 준비되었을 때 게임 시작 가능 알림
            wsService.notifyGameReadyToStart(parseInt(roomId), gameStartCheck.data, request.log.error);
          }
        } catch (wsError) {
          request.log.error("WebSocket broadcast failed:", wsError);
        }
      }, 100); // 100ms 지연으로 API 응답 완료 후 전송 보장
    }

    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 시작 가능 여부 확인
 */
export const checkGameStart = async (request, reply) => {
  try {
    const { roomId } = request.params;
    const result = await tournamentService.checkGameStartReady(parseInt(roomId), request.server.prisma);

    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 매칭 셔플
 */
export const shuffleMatches = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const roomIdNum = parseInt(roomId);

    if (!roomIdNum || isNaN(roomIdNum)) {
      return sendResponse(reply, createErrorResponse("Invalid room ID", 400, "INVALID_ROOM_ID"));
    }

    const result = await tournamentService.shuffleMatches(userId, roomIdNum, request.server.prisma);

    // WebSocket으로 셔플 결과 브로드캐스트
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      wsService.notifyMatchesShuffled(roomIdNum, result.data.tournament, request.log.error);
    }

    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    request.log.error(`Failed to shuffle matches for room ${request.params.roomId}: ${error.message}`);
    throw error;
  }
};

/**
 * 게임 결과 저장 (프론트 gameOver 수신 후 호출)
 */
export const saveMatchResult = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const result = await playerService.saveMatchResult(
      userId,
      parseInt(roomId),
      request.body,
      request.server.prisma,
    );
    return sendServiceResponse(reply, result, 200);
  } catch (error) {
    request.log.error(`Failed to save match result: ${error.message}`);
    throw error;
  }
};

/**
 * 토너먼트 시작
 */
export const startTournament = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const { roomId } = request.params;
    const roomIdNum = parseInt(roomId);

    if (!roomIdNum || isNaN(roomIdNum)) {
      return sendResponse(reply, createErrorResponse("Invalid room ID", 400, "INVALID_ROOM_ID"));
    }

    const result = await tournamentService.startTournament(userId, roomIdNum, request.server.prisma);

    // API 응답을 먼저 전송
    const response = sendServiceResponse(reply, result, 200);

    // WebSocket으로 토너먼트 시작 알림
    const wsService = getWebSocketEventService(request);
    if (wsService) {
      setTimeout(async () => {
        try {
          wsService.notifyTournamentStarted(roomIdNum, result.data.tournament, result.data.room, request.log.error);
        } catch (wsError) {
          request.log.error("WebSocket broadcast failed:", wsError);
        }
      }, 100);
    }

    return response;
  } catch (error) {
    request.log.error(`Failed to start tournament for room ${request.params.roomId}: ${error.message}`);
    throw error; // Fastify 에러 핸들러로 전파
  }
};
