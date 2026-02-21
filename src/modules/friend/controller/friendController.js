import * as friendService from "#modules/friend/service/friendService.js";
import { sendServiceResponse } from "#shared/index.js";
import { getWebSocketEventService } from "#modules/friend/service/websocketEventService.js";

export const recvfriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.recvUserfriendlist(
    userId,
    request.server.prisma,
  );
  return sendServiceResponse(reply, result, 200);
};

export const sendfriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.sendUserfriendlist(
    userId,
    request.server.prisma,
  );
  return sendServiceResponse(reply, result, 200);
};

export const updateFriendStatus = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body;
  const { friendId, status } = userData;

  const result = await friendService.updateFriendStatus(
    userId,
    userData,
    request.server.prisma,
  );
  const wsService = getWebSocketEventService(request);
  if (wsService) {
    wsService.notifyFriendStatusChange(
      friendId,
      { id: userId, nickname: request.user.nickname },
      status,
      request.log.error,
    );
  }
  return sendServiceResponse(reply, result, 200);
};

export const requestFriend = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body;
  const result = await friendService.requestFriend(
    userId,
    userData,
    request.server.prisma,
  );

  const wsService = getWebSocketEventService(request);
  if (wsService) {
    wsService.notifyFriendRequest(
      request.body.receiverId,
      { id: userId, nickname: request.user.nickname },
      request.log.error,
    );
  }

  return sendServiceResponse(reply, result, 200);
};

export const acceptedFriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.acceptedFriendlist(
    userId,
    request.server.prisma,
  );
  return sendServiceResponse(reply, result, 200);
};
