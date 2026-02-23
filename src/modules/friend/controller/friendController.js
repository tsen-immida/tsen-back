import * as friendService from "#modules/friend/service/friendService.js";
import { sendServiceResponse } from "#shared/index.js";

const STATUS_MSG_MAP = {
  ACCEPTED: "수락했습니다.",
  DECLINED: "거절했습니다.",
  BLOCKED: "차단했습니다.",
  PENDING: "요청했습니다.",
};

export const recvfriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.recvUserfriendlist(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};

export const sendfriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.sendUserfriendlist(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};

export const updateFriendStatus = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body; // { friendName, status }

  const result = await friendService.updateFriendStatus(userId, userData, request.server.prisma);

  if (result.success) {
    const { socketService } = request.server;
    if (socketService) {
      // 나(userId)를 제외한 상대방에게 알림 전송
      const targetId =
        result.data.requesterId === userId ? result.data.receiverId : result.data.requesterId;
      socketService.sendToUser(targetId, "friend:status_changed", {
        from: { id: userId, nickname: request.user.nickname },
        status: userData.status,
        message: `${request.user.nickname}님이 친구 요청을 ${STATUS_MSG_MAP[userData.status] ?? "처리했습니다."}`,
      });
    }
  }

  return sendServiceResponse(reply, result, 200);
};

export const requestFriend = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body; // { receiverName }

  const result = await friendService.requestFriend(userId, userData, request.server.prisma);

  if (result.success) {
    const { socketService } = request.server;
    if (socketService) {
      socketService.sendToUser(result.data.receiverId, "friend:request_received", {
        requester: { id: userId, username: request.user.username, nickname: request.user.nickname },
        message: `${request.user.nickname}님이 친구 요청을 보냈습니다.`,
      });
    }
  }

  return sendServiceResponse(reply, result, 200);
};

export const acceptedFriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.acceptedFriendlist(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};
