import * as userService from "../service/userService.js";

// 사용자의 게임 히스토리 리스트 조회
export const getGameHistories = async (request, reply) => {
  const { username } = request.params;

  const result = await userService.getGameHistories(username, request.query, request.server.prisma);

  return reply.code(200).send(result);
};

// 사용자 통계 조회
export const getUserStats = async (request, reply) => {
  const { username } = request.params;

  const result = await userService.getUserStats(username, request.server.prisma);

  return reply.code(200).send(result);
};
