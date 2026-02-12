/**
 * WebSocket Event Service - WebSocket 이벤트 발송을 위한 유틸리티
 */

/**
 * WebSocket 이벤트 발송 클래스
 */
export class WebSocketEventService {
  constructor(websocketServer) {
    this.websocketServer = websocketServer;
  }

  /**
   * 안전한 WebSocket 이벤트 발송
   */
  safeSend(sendFunction, eventType, data, errorLogger) {
    if (!this.websocketServer) {
      if (errorLogger) {
        errorLogger(`WebSocket server not available for event: ${eventType}`);
      }
      return false;
    }

    try {
      sendFunction();
      return true;
    } catch (error) {
      if (errorLogger) {
        errorLogger(`WebSocket event failed (${eventType}):`, error);
      }
      return false;
    }
  }

  /**
   * 룸 생성 이벤트
   */
  notifyRoomCreated(room, logger) {
    return this.safeSend(() => this.websocketServer.broadcast("room:created", room), "room:created", room, logger);
  }

  /**
   * 플레이어 룸 참가 이벤트
   */
  notifyPlayerJoined(roomId, userId, room, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "room:player_joined", {
          roomId,
          userId,
          room,
        }),
      "room:player_joined",
      { roomId, userId, room },
      logger,
    );
  }

  /**
   * 플레이어 룸 나감 이벤트
   */
  notifyPlayerLeft(roomId, userId, room, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "room:player_left", {
          roomId,
          userId,
          room,
        }),
      "room:player_left",
      { roomId, userId, room },
      logger,
    );
  }

  /**
   * 룸 삭제 이벤트
   */
  notifyRoomDeleted(roomId, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcast("room:deleted", {
          roomId,
        }),
      "room:deleted",
      { roomId },
      logger,
    );
  }

  /**
   * 호스트 변경 이벤트
   */
  notifyHostChanged(roomId, newHostId, room, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "room:host_changed", {
          roomId,
          newHostId,
          room,
        }),
      "room:host_changed",
      { roomId, newHostId, room },
      logger,
    );
  }

  /**
   * 준비 상태 변경 이벤트
   */
  notifyReadyChanged(roomId, userId, isReady, room, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "room:ready_changed", {
          roomId,
          userId,
          isReady,
          room,
        }),
      "room:ready_changed",
      { roomId, userId, isReady, room },
      logger,
    );
  }

  /**
   * 게임 시작 가능 상태 알림
   */
  notifyGameReadyToStart(roomId, gameStartInfo, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "game:ready_to_start", {
          roomId,
          message: "All players are ready! Host can start the tournament.",
          gameStartInfo,
        }),
      "game:ready_to_start",
      { roomId, gameStartInfo },
      logger,
    );
  }

  /**
   * 매칭 셔플 이벤트
   */
  notifyMatchesShuffled(roomId, tournament, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "tournament:shuffled", {
          roomId,
          tournament,
        }),
      "tournament:shuffled",
      { roomId, tournament },
      logger,
    );
  }

  /**
   * 토너먼트 시작 이벤트
   */
  notifyTournamentStarted(roomId, tournament, room, logger) {
    const success1 = this.safeSend(
      () =>
        this.websocketServer.broadcastToRoom(roomId, "tournament:started", {
          roomId,
          tournament,
          room,
        }),
      "tournament:started",
      { roomId, tournament, room },
      logger,
    );

    const success2 = this.safeSend(
      () =>
        this.websocketServer.broadcast("room:status_changed", {
          roomId,
          status: "tournament_started",
          room,
        }),
      "room:status_changed",
      { roomId, status: "tournament_started", room },
      logger,
    );

    return success1 && success2;
  }

  /**
   * 룸 상태 변경 이벤트 (일반적인 용도)
   */
  notifyRoomStatusChanged(roomId, status, room, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.broadcast("room:status_changed", {
          roomId,
          status,
          room,
        }),
      "room:status_changed",
      { roomId, status, room },
      logger,
    );
  }

  /**
   * 에러 이벤트 (특정 사용자에게)
   */
  notifyError(userId, error, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.sendToUser(userId, "error", {
          message: error.message || "An error occurred",
          code: error.code || "UNKNOWN_ERROR",
        }),
      "error",
      { userId, error },
      logger,
    );
  }
}

/**
 * WebSocket 이벤트 서비스 팩토리
 */
export function createWebSocketEventService(websocketServer) {
  return new WebSocketEventService(websocketServer);
}

/**
 * 컨트롤러에서 사용하기 위한 헬퍼 함수
 */
export function getWebSocketEventService(request) {
  if (!request.server.websocketServer) {
    return null;
  }

  return new WebSocketEventService(request.server.websocketServer);
}
