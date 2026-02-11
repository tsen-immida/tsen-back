import * as userService from "#modules/user/service/userService.js";
import { sendServiceResponse } from "#shared/index.js";

// 사용자의 게임 히스토리 리스트 조회
export const getGameHistories = async (request, reply) => {
  const { username } = request.params;

  const result = await userService.getGameHistories(username, request.query, request.server.prisma);

  return sendServiceResponse(reply, result, 200);
};

// 사용자 통계 조회
export const getUserStats = async (request, reply) => {
  const { username } = request.params;

  const result = await userService.getUserStats(username, request.server.prisma);

  return sendServiceResponse(reply, result, 200);
};
