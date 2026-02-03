import * as gameService from "../service/gameService.js";

/**
 * 게임 룸 생성
 */
export const createGameRoom = async (request, reply) => {
  try {
    const userId = request.user.userId;
    const result = await gameService.createGameRoom(userId, request.body, request.server.prisma);

    // TODO: WebSocket으로 새 룸 생성 알림
    // if (request.server.websocketServer) {
    //   request.server.websocketServer.broadcast('room:created', result.data.room);
    // }

    return reply.code(201).send(result);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};

/**
 * 게임 룸 목록 조회
 */
export const getGameRoomList = async (request, reply) => {
  try {
    const result = await gameService.getGameRoomList(request.query, request.server.prisma);
    return reply.code(200).send(result);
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
    const result = await gameService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
    return reply.code(200).send(result);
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
    const result = await gameService.joinGameRoom(userId, parseInt(roomId), request.body, request.server.prisma);

    // TODO: WebSocket으로 플레이어 참가 알림
    // if (request.server.websocketServer) {
    //   const roomDetail = await gameService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
    //   request.server.websocketServer.broadcastToRoom(parseInt(roomId), 'room:player_joined', {
    //     roomId: parseInt(roomId),
    //     userId,
    //     room: roomDetail.data.room
    //   });
    // }

    return reply.code(200).send(result);
  } catch (error) {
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
    const result = await gameService.leaveGameRoom(userId, parseInt(roomId), request.server.prisma);

    // TODO: WebSocket으로 플레이어 나감 알림
    // if (request.server.websocketServer) {
    //   try {
    //     const roomDetail = await gameService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
    //     request.server.websocketServer.broadcastToRoom(parseInt(roomId), 'room:player_left', {
    //       roomId: parseInt(roomId),
    //       userId,
    //       room: roomDetail.data.room
    //     });
    //   } catch (error) {
    //     // 룸이 삭제된 경우 (호스트가 마지막으로 나간 경우)
    //     request.server.websocketServer.broadcast('room:deleted', {
    //       roomId: parseInt(roomId)
    //     });
    //   }
    // }

    return reply.code(200).send(result);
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
    const result = await gameService.toggleReady(userId, parseInt(roomId), request.server.prisma);

    // TODO: WebSocket으로 준비 상태 변경 알림
    // if (request.server.websocketServer) {
    //   const roomDetail = await gameService.getGameRoomDetail(parseInt(roomId), request.server.prisma);
    //   request.server.websocketServer.broadcastToRoom(parseInt(roomId), 'room:ready_changed', {
    //     roomId: parseInt(roomId),
    //     userId,
    //     isReady: result.data.isReady,
    //     room: roomDetail.data.room
    //   });
    // }

    return reply.code(200).send(result);
  } catch (error) {
    throw error; // Fastify 에러 핸들러로 전파
  }
};
