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
   * 친구 요청 알림 (특정 사용자에게)
   */
  notifyFriendRequest(receiverId, requesterInfo, logger) {
    return this.safeSend(
      () =>
        this.websocketServer.sendToUser(receiverId, "friend:request_received", {
          requester: requesterInfo,
          message: `${requesterInfo.nickname}님이 친구 요청을 보냈습니다.`,
        }),
      "friend:request_received",
      { receiverId, requesterInfo },
      logger,
    );
  }

  /**
   * status 변경 알림
   */
  notifyFriendStatusChange(targetId, targetInfo, status, logger) {
    const msg = {
      ACCEPTED: "수락",
      DECLINED: "거절",
      BLOCKED: "차단",
      PENDING: "요청",
    };
    return this.safeSend(
      () =>
        this.websocketServer.sendToUser(targetId, "friend:status_changed", {
          friend: targetInfo,
          status: status,
          message: `${targetInfo.nickname}님이 ${msg[status]}`,
        }),
      "friend:status_changed",
      { targetId, targetInfo },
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
