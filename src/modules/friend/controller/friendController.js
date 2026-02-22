import * as friendService from "#modules/friend/service/friendService.js";
import { sendServiceResponse } from "#shared/index.js";
import { getWebSocketEventService } from "#modules/friend/service/websocketEventService.js";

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

  const wsService = getWebSocketEventService(request);
  if (wsService && result.success) {
    const targetId = result.data.requesterId;

    wsService.notifyFriendStatusChange(
      targetId,
      { id: userId, nickname: request.user.nickname }, // 알림을 발생시킨 사람(나)
      userData.status,
      request.log.error,
    );
  }

  return sendServiceResponse(reply, result, 200);
};

export const requestFriend = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body; // { receiverName }

  const result = await friendService.requestFriend(userId, userData, request.server.prisma);

  const wsService = getWebSocketEventService(request);
  if (wsService && result.success) {
    wsService.notifyFriendRequest(
      result.data.receiverId,
      { id: userId, nickname: request.user.nickname },
      request.log.error,
    );
  }

  return sendServiceResponse(reply, result, 200);
};

export const acceptedFriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.acceptedFriendlist(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};
