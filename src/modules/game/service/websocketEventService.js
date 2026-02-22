export class WebSocketEventService {
  constructor(socketService) {
    // 플러그인에서 등록한 socketService (io 포함)를 주입받습니다.
    this.socketService = socketService;
  }

  /**
   * 안전한 Socket 이벤트 발송 유틸리티
   */
  safeSend(sendFunction, eventType, logger) {
    if (!this.socketService) {
      if (logger) logger(`Socket service not available for event: ${eventType}`);
      return false;
    }

    try {
      sendFunction();
      return true;
    } catch (error) {
      if (logger) logger(`Socket event failed (${eventType}):`, error);
      return false;
    }
  }

  /** 룸 생성 알림 (전체 브로드캐스트) */
  notifyRoomCreated(room, logger) {
    return this.safeSend(() => this.socketService.broadcast("room:created", room), "room:created", logger);
  }

  /** 플레이어 참가 알림 (전체 알림으로 목록 갱신 + 해당 룸 알림) */
  notifyPlayerJoined(roomId, userId, room, logger) {
    return this.safeSend(
      () => {
        // 1. 전체 유저에게 목록 업데이트 알림
        this.socketService.broadcast("room:player_joined", { roomId, userId, room });
        // 2. 해당 방 유저들에게 알림 (필요 시)
        this.socketService.broadcastToRoom(roomId.toString(), "room:update", { room });
      },
      "room:player_joined",
      logger,
    );
  }

  /** 플레이어 퇴장 알림 */
  notifyPlayerLeft(roomId, userId, room, logger) {
    return this.safeSend(
      () => {
        this.socketService.broadcast("room:player_left", { roomId, userId, room });
      },
      "room:player_left",
      logger,
    );
  }

  /** 룸 삭제 알림 */
  notifyRoomDeleted(roomId, logger) {
    return this.safeSend(() => this.socketService.broadcast("room:deleted", { roomId }), "room:deleted", logger);
  }

  /** 준비 상태 변경 알림 (해당 룸에만) */
  notifyReadyChanged(roomId, userId, isReady, room, logger) {
    return this.safeSend(
      () =>
        this.socketService.broadcastToRoom(roomId.toString(), "room:ready_changed", {
          roomId,
          userId,
          isReady,
          room,
        }),
      "room:ready_changed",
      logger,
    );
  }

  /** 게임 시작 가능 상태 알림 */
  notifyGameReadyToStart(roomId, gameStartInfo, logger) {
    return this.safeSend(
      () =>
        this.socketService.broadcastToRoom(roomId.toString(), "game:ready_to_start", {
          roomId,
          message: "모든 플레이어가 준비되었습니다! 호스트가 토너먼트를 시작할 수 있습니다.",
          gameStartInfo,
        }),
      "game:ready_to_start",
      logger,
    );
  }

  /** 매칭 셔플 결과 알림 */
  notifyMatchesShuffled(roomId, tournament, logger) {
    return this.safeSend(
      () =>
        this.socketService.broadcastToRoom(roomId.toString(), "tournament:shuffled", {
          roomId,
          tournament,
        }),
      "tournament:shuffled",
      logger,
    );
  }

  /** 토너먼트 시작 알림 */
  notifyTournamentStarted(roomId, tournament, room, logger) {
    return this.safeSend(
      () => {
        // 해당 방 유저들에게 시작 알림
        this.socketService.broadcastToRoom(roomId.toString(), "tournament:started", {
          roomId,
          tournament,
          room,
        });
        // 로비에 있는 유저들에게 방 상태 변경(진행중) 알림
        this.socketService.broadcast("room:status_changed", {
          roomId,
          status: "tournament_started",
          room,
        });
      },
      "tournament:started",
      logger,
    );
  }

  /** 에러 알림 (특정 유저에게만) */
  notifyError(userId, error, logger) {
    return this.safeSend(
      () =>
        this.socketService.sendToUser(userId, "error", {
          message: error.message || "An error occurred",
          code: error.code || "UNKNOWN_ERROR",
        }),
      "error",
      logger,
    );
  }
}

/** 헬퍼 함수: 컨트롤러에서 소켓 서비스 가져오기 */
export function getWebSocketEventService(request) {
  if (!request.server.socketService) return null;
  return new WebSocketEventService(request.server.socketService);
}
