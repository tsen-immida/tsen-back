export class WebSocketEventService {
  constructor(socketService) {
    this.socketService = socketService;
  }

  /**
   * 안전한 Socket.io 이벤트 발송
   */
  safeSend(sendFunction, eventType, errorLogger) {
    if (!this.socketService) {
      if (errorLogger) {
        errorLogger(`Socket service not available for event: ${eventType}`);
      }
      return false;
    }

    try {
      sendFunction();
      return true;
    } catch (error) {
      if (errorLogger) {
        errorLogger(`Socket event failed (${eventType}):`, error);
      }
      return false;
    }
  }

  /**
   * 친구 요청 알림
   */
  notifyFriendRequest(receiverId, requesterInfo, logger) {
    return this.safeSend(
      () =>
        this.socketService.sendToUser(receiverId, "friend:request_received", {
          requester: requesterInfo,
          message: `${requesterInfo.nickname}님이 친구 요청을 보냈습니다.`,
        }),
      "friend:request_received",
      logger,
    );
  }

  /**
   * 상태 변경 알림 (수락/거절 등)
   */
  notifyFriendStatusChange(targetId, changerInfo, status, logger) {
    const msgMap = {
      ACCEPTED: "수락했습니다.",
      DECLINED: "거절했습니다.",
      BLOCKED: "차단했습니다.",
      PENDING: "요청했습니다.",
    };

    return this.safeSend(
      () =>
        this.socketService.sendToUser(targetId, "friend:status_changed", {
          from: changerInfo,
          status: status,
          message: `${changerInfo.nickname}님이 친구 요청을 ${msgMap[status] || "처리했습니다."}`,
        }),
      "friend:status_changed",
      logger,
    );
  }
}

export function getWebSocketEventService(request) {
  // 플러그인에서 등록한 socketService 데코레이터를 확인합니다.
  if (!request.server.socketService) {
    return null;
  }
  return new WebSocketEventService(request.server.socketService);
}
