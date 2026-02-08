import * as twoFactorService from "../service/twoFactorService.js";
import * as authService from "../service/authService.js";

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
  const { tempToken, token } = request.body;

  // 임시 토큰을 사용한 2FA 검증
  const verifyResult = await twoFactorService.verifyTwoFactorWithTempToken(tempToken, token, request.server.prisma);

  if (verifyResult.success) {
    // 2FA 검증 성공 시 응답 형태 조정
    const responseData = {
      expiresIn: verifyResult.data.expiresIn,
      user: verifyResult.data.user,
      tokens: verifyResult.data.tokens,
      verified: verifyResult.data.verified,
      usedBackupCode: verifyResult.data.usedBackupCode,
    };

    return reply.code(200).send({
      success: true,
      data: responseData,
    });
  }

  return reply.code(401).send(verifyResult);
};

// 백업 코드 재생성
export const regenerateBackupCodes = async (request, reply) => {
  const userId = request.user.userId;
  const { token } = request.body;
  const result = await twoFactorService.regenerateBackupCodes(userId, token, request.server.prisma);
  return reply.code(200).send(result);
};
