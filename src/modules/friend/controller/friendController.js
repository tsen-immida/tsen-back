import * as friendService from "../service/friendService.js";

export const recvfriendlist = async (request, reply) => {
  const userId = request.user.userId;
  const result = await friendService.recvUservfriendlist(
    userId,
    request.server.prisma,
  );
  return reply.code(200).send(result);
};

export const updateFriendStatus = async (request, reply) => {
  const userId = request.user.userId;
  const userData = request.body;
  const result = await friendService.updateFriendStatus(
    userId,
    userData,
    request.server.prisma,
  );
  return reply.code(200).send(result);
};
