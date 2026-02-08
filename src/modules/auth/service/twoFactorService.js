import {
  generateTwoFactorSecret,
  generateQRCode,
  verifyTwoFactorToken,
  generateBackupCodes,
  verifyBackupCode,
  encryptSecret,
  decryptSecret,
} from "../../../shared/utils/twoFactor.js";
import { verifyTempToken } from "../utils/tempToken.js";
import {
  UserNotFoundError,
  TwoFactorAlreadyEnabledError,
  TwoFactorNotEnabledError,
  InvalidTwoFactorTokenError,
  InvalidCredentialsError,
} from "../../../shared/errors/index.js";
import { completeTwoFactorLogin } from "./authService.js";
import { TWO_FACTOR_CONSTANTS, TWO_FACTOR_MESSAGES } from "../../../shared/utils/twoFactorConstants.js";

/**
 * 토큰 타입 검증 헬퍼 함수
 */
const isValidTotpToken = token => {
  return token.length === TWO_FACTOR_CONSTANTS.TOTP_TOKEN_LENGTH && /^\d+$/.test(token);
};

const isValidBackupCode = token => {
  return token.length >= TWO_FACTOR_CONSTANTS.BACKUP_CODE_MIN_LENGTH && /^[A-F0-9\-]+$/i.test(token);
};

/**
 * 2FA 설정 시작 (QR 코드 생성)
 */
export const setupTwoFactor = async (userId, prismaClient) => {
  const prisma = prismaClient;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, twoFactorEnabled: true },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (user.twoFactorEnabled) {
    throw new TwoFactorAlreadyEnabledError();
  }

  const { secret, otpauthUrl } = generateTwoFactorSecret(user.email);
  const qrCodeDataUrl = await generateQRCode(otpauthUrl);
  const backupCodes = generateBackupCodes();

  const encryptedSecret = encryptSecret(secret);
  const encryptedBackupCodes = encryptSecret(JSON.stringify(backupCodes));

  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorSecret: encryptedSecret,
      backupCodes: encryptedBackupCodes,
    },
  });

  return {
    success: true,
    data: {
      qrCodeDataUrl,
      secret,
      backupCodes,
      message: TWO_FACTOR_MESSAGES.SETUP_SUCCESS,
    },
  };
};

/**
 * 2FA 활성화 (토큰 검증 후)
 */
export const enableTwoFactor = async (userId, token, prismaClient) => {
  const prisma = prismaClient;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, twoFactorEnabled: true, twoFactorSecret: true, backupCodes: true },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (user.twoFactorEnabled) {
    throw new TwoFactorAlreadyEnabledError();
  }

  if (!user.twoFactorSecret) {
    throw new Error(TWO_FACTOR_MESSAGES.SETUP_REQUIRED);
  }

  const secret = decryptSecret(user.twoFactorSecret);
  let isValid = false;

  if (isValidTotpToken(token)) {
    isValid = verifyTwoFactorToken(token, secret);
  }

  if (!isValid && user.backupCodes && isValidBackupCode(token)) {
    const backupCodes = JSON.parse(decryptSecret(user.backupCodes));
    const result = verifyBackupCode(token, backupCodes);
    isValid = result.isValid;
  }

  if (!isValid) {
    throw new InvalidTwoFactorTokenError();
  }

  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: true },
  });

  return {
    success: true,
    message: TWO_FACTOR_MESSAGES.ENABLE_SUCCESS,
  };
};

/**
 * 2FA 비활성화
 */
export const disableTwoFactor = async (userId, token, prismaClient) => {
  const prisma = prismaClient;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, twoFactorEnabled: true, twoFactorSecret: true, backupCodes: true },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (!user.twoFactorEnabled) {
    throw new TwoFactorNotEnabledError();
  }

  let isValid = false;

  if (isValidTotpToken(token)) {
    const secret = decryptSecret(user.twoFactorSecret);
    isValid = verifyTwoFactorToken(token, secret);
  }

  if (!isValid && user.backupCodes && isValidBackupCode(token)) {
    const backupCodes = JSON.parse(decryptSecret(user.backupCodes));
    const result = verifyBackupCode(token, backupCodes);
    isValid = result.isValid;

    if (isValid) {
      const encryptedRemainingCodes = encryptSecret(JSON.stringify(result.remainingCodes));
      await prisma.user.update({
        where: { id: userId },
        data: { backupCodes: encryptedRemainingCodes },
      });
    }
  }

  if (!isValid) {
    throw new InvalidTwoFactorTokenError();
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: null,
    },
  });

  return {
    success: true,
    message: TWO_FACTOR_MESSAGES.DISABLE_SUCCESS,
  };
};

/**
 * 2FA 토큰 검증 (로그인 시)
 */
export const verifyTwoFactor = async (userId, token, prismaClient) => {
  const prisma = prismaClient;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      nickname: true,
      twoFactorEnabled: true,
      twoFactorSecret: true,
      backupCodes: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (!user.twoFactorEnabled) {
    throw new TwoFactorNotEnabledError();
  }

  let isValid = false;
  let usedBackupCode = false;

  if (isValidTotpToken(token)) {
    const secret = decryptSecret(user.twoFactorSecret);
    isValid = verifyTwoFactorToken(token, secret);
  }

  if (!isValid && user.backupCodes && isValidBackupCode(token)) {
    const backupCodes = JSON.parse(decryptSecret(user.backupCodes));
    const result = verifyBackupCode(token, backupCodes);
    isValid = result.isValid;
    usedBackupCode = result.isValid;

    if (isValid) {
      const encryptedRemainingCodes = encryptSecret(JSON.stringify(result.remainingCodes));
      await prisma.user.update({
        where: { id: userId },
        data: { backupCodes: encryptedRemainingCodes },
      });
    }
  }

  if (!isValid) {
    throw new InvalidTwoFactorTokenError();
  }

  const result = await completeTwoFactorLogin(user.id, prisma);

  return {
    success: true,
    data: {
      ...result,
      verified: true,
      usedBackupCode,
    },
  };
};

/**
 * 백업 코드 재생성
 */
export const regenerateBackupCodes = async (userId, token, prismaClient) => {
  const prisma = prismaClient;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, twoFactorEnabled: true, twoFactorSecret: true },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (!user.twoFactorEnabled) {
    throw new TwoFactorNotEnabledError();
  }

  if (!isValidTotpToken(token)) {
    throw new InvalidTwoFactorTokenError();
  }

  const secret = decryptSecret(user.twoFactorSecret);
  const isValid = verifyTwoFactorToken(token, secret);
  if (!isValid) {
    throw new InvalidTwoFactorTokenError();
  }

  const newBackupCodes = generateBackupCodes();
  const encryptedBackupCodes = encryptSecret(JSON.stringify(newBackupCodes));

  await prisma.user.update({
    where: { id: userId },
    data: { backupCodes: encryptedBackupCodes },
  });

  return {
    success: true,
    message: TWO_FACTOR_MESSAGES.CODES_REGENERATED,
    data: { backupCodes: newBackupCodes },
  };
};

/**
 * 임시 토큰을 사용한 2FA 토큰 검증 (로그인 시)
 */
export const verifyTwoFactorWithTempToken = async (tempToken, token, prismaClient) => {
  const prisma = prismaClient;

  // 임시 토큰 검증 및 userId 추출
  let decoded;
  try {
    decoded = verifyTempToken(tempToken);
  } catch (error) {
    throw new InvalidCredentialsError("Invalid or expired temporary token");
  }

  const userId = decoded.userId;

  // 기존 verifyTwoFactor 로직 재사용
  return verifyTwoFactor(userId, token, prismaClient);
};
