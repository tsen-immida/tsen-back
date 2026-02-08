import {
  hashPassword,
  comparePassword,
  generateTokenPayload,
  generateRefreshTokenPayload,
  formatTokenResponse,
} from "../../../shared/utils/index.js";
import { generateTempToken, verifyTempToken } from "../utils/tempToken.js";
import {
  EmailAlreadyExistsError,
  UsernameAlreadyExistsError,
  NicknameAlreadyExistsError,
  UserNotFoundError,
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  InvalidTokenTypeError,
  NoChangesProvidedError,
  TwoFactorRequiredError,
} from "../../../shared/errors/index.js";
import { jwtService } from "../../../shared/services/jwtService.js";
import { getServerConfig } from "../../../shared/config/server.js";

const config = getServerConfig();

// 회원가입
export const signup = async (userData, prismaClient) => {
  const prisma = prismaClient;
  const { email, password, username, nickname } = userData;

  // 이메일 중복 체크
  const existingUserByEmail = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUserByEmail) {
    throw new EmailAlreadyExistsError();
  }

  // username 중복 체크
  const existingUserByUsername = await prisma.user.findUnique({
    where: { username },
  });

  if (existingUserByUsername) {
    throw new UsernameAlreadyExistsError();
  }

  // TODO
  // 닉네임 중복 체크 (닉네임 중복 체크한다면 수정)
  // const existingUserByNickname = await prisma.user.findUnique({
  //   where: { nickname },
  // });
  //
  // if (existingUserByNickname) {
  //   throw new Error("NICKNAME_ALREADY_EXISTS");
  // }

  // 비밀번호 해싱
  const hashedPassword = await hashPassword(password);

  // 사용자 생성
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      username,
      nickname,
    },
  });

  // JWT 토큰 생성
  const tokenPayload = generateTokenPayload(user);
  const refreshPayload = generateRefreshTokenPayload(user.id);

  const accessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
  const refreshToken = jwtService.sign(refreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

  return formatTokenResponse(accessToken, refreshToken, user);
};

// 로그인
export const signin = async (email, password, prismaClient) => {
  const prisma = prismaClient;
  // 사용자 존재 확인
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      password: true,
      username: true,
      nickname: true,
      twoFactorEnabled: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  // 비밀번호 검증
  const isValidPassword = await comparePassword(password, user.password);
  if (!isValidPassword) {
    throw new InvalidCredentialsError();
  }

  // 2FA가 활성화된 경우
  if (user.twoFactorEnabled) {
    // 임시 토큰 생성하여 2FA 검증 단계로 이동
    const tempToken = generateTempToken(user.id);

    return {
      success: false,
      requiresTwoFactor: true,
      tempToken,
      message: "Two-factor authentication required",
      code: "TWO_FACTOR_REQUIRED",
      statusCode: 401, // 에러가 아닌 정상적인 플로우
    };
  }

  // JWT 토큰 생성
  const tokenPayload = generateTokenPayload(user);
  const refreshPayload = generateRefreshTokenPayload(user.id);

  const accessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
  const refreshToken = jwtService.sign(refreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

  return formatTokenResponse(accessToken, refreshToken, user);
};

// 2FA 검증 후 로그인 완료
export const completeTwoFactorLogin = async (userId, prismaClient) => {
  const prisma = prismaClient;

  // 사용자 조회
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      nickname: true,
      twoFactorEnabled: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (!user.twoFactorEnabled) {
    throw new Error("Two-factor authentication is not enabled for this user");
  }

  // JWT 토큰 생성
  const tokenPayload = generateTokenPayload(user);
  const refreshPayload = generateRefreshTokenPayload(user.id);

  const accessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
  const refreshToken = jwtService.sign(refreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

  return {
    expiresIn: 3600,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      nickname: user.nickname,
    },
    tokens: {
      accessToken,
      refreshToken,
    },
  };
};

// 임시 토큰을 사용한 2FA 로그인 완료
export const completeTwoFactorLoginWithToken = async (tempToken, prismaClient) => {
  const prisma = prismaClient;

  // 임시 토큰 검증 및 디코드
  let decoded;
  try {
    decoded = verifyTempToken(tempToken);
  } catch (error) {
    throw new InvalidCredentialsError("Invalid or expired temporary token");
  }

  const userId = decoded.userId;

  // 사용자 조회
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      nickname: true,
      twoFactorEnabled: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  if (!user.twoFactorEnabled) {
    throw new Error("Two-factor authentication is not enabled for this user");
  }

  // JWT 토큰 생성
  const tokenPayload = generateTokenPayload(user);
  const refreshPayload = generateRefreshTokenPayload(user.id);

  const accessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
  const refreshToken = jwtService.sign(refreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

  return formatTokenResponse(accessToken, refreshToken, user);
};

// 토큰 갱신
export const refreshToken = async (refreshToken, prismaClient) => {
  const prisma = prismaClient;
  try {
    // 리프레시 토큰 검증
    const decoded = jwtService.verify(refreshToken);

    if (decoded.type !== "refresh") {
      throw new InvalidTokenTypeError();
    }

    // 사용자 정보 조회
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    // 새 액세스 토큰 생성
    const tokenPayload = generateTokenPayload(user);
    const newRefreshPayload = generateRefreshTokenPayload(user.id);

    const newAccessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
    const newRefreshToken = jwtService.sign(newRefreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

    return formatTokenResponse(newAccessToken, newRefreshToken, user);
  } catch (error) {
    if (error instanceof InvalidTokenTypeError || error instanceof UserNotFoundError) {
      throw error; // 이미 적절한 커스텀 에러이므로 그대로 throw
    }
    throw new InvalidRefreshTokenError();
  }
};

// 프로필 조회
export const getUserProfile = async (userId, prismaClient) => {
  const prisma = prismaClient;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      nickname: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError();
  }

  return {
    success: true,
    data: user,
  };
};

// 프로필 수정
export const updateUserProfile = async (userId, updateData, prismaClient) => {
  const prisma = prismaClient;
  const { username, nickname } = updateData;

  const dataToUpdate = {};
  if (username) dataToUpdate.username = username;
  if (nickname) dataToUpdate.nickname = nickname;

  if (Object.keys(dataToUpdate).length === 0) {
    throw new NoChangesProvidedError();
  }

  // username 중복 체크 (현재 사용자 제외)
  if (username) {
    const existingUser = await prisma.user.findFirst({
      where: {
        username,
        NOT: { id: userId },
      },
    });

    if (existingUser) {
      throw new UsernameAlreadyExistsError();
    }
  }

  // 닉네임 중복 체크 (현재 사용자 제외) - 필요한 경우
  // if (nickname) {
  //   const existingUser = await prisma.user.findFirst({
  //     where: {
  //       nickname,
  //       NOT: { id: userId },
  //     },
  //   });
  //
  //   if (existingUser) {
  //     throw new Error("NICKNAME_ALREADY_EXISTS");
  //   }
  // }

  // 프로필 업데이트
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: dataToUpdate,
    select: {
      id: true,
      // email: true,
      username: true,
      nickname: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    success: true,
    data: updatedUser,
  };
};
