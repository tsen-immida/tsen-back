import * as twoFactorService from "../service/twoFactorService.js";

// 2FA 설정 시작 (QR 코드 생성)
export const setupTwoFactor = async (request, reply) => {
  const userId = request.user.userId;
  const result = await twoFactorService.setupTwoFactor(userId, request.server.prisma);
  return reply.code(200).send(result);
};

// 2FA 활성화 (토큰 검증)
export const enableTwoFactor = async (request, reply) => {
  const userId = request.user.userId;
  const { token } = request.body;
  const result = await twoFactorService.enableTwoFactor(userId, token, request.server.prisma);
  return reply.code(200).send(result);
};

// 2FA 비활성화
export const disableTwoFactor = async (request, reply) => {
  const userId = request.user.userId;
  const { token } = request.body;
  const result = await twoFactorService.disableTwoFactor(userId, token, request.server.prisma);
  return reply.code(200).send(result);
};

// 2FA 토큰 검증 (로그인 시)
export const verifyTwoFactor = async (request, reply) => {
  const { userId, token } = request.body;
  const result = await twoFactorService.verifyTwoFactor(userId, token, request.server.prisma);
  return reply.code(200).send(result);
};

// 백업 코드 재생성
export const regenerateBackupCodes = async (request, reply) => {
  const userId = request.user.userId;
  const { token } = request.body;
  const result = await twoFactorService.regenerateBackupCodes(userId, token, request.server.prisma);
  return reply.code(200).send(result);
};
