import { generateTokenPayload, generateRefreshTokenPayload, formatTokenResponse } from "#shared/utils/index.js";
import { jwtService } from "#shared/services/jwtService.js";
import { getServerConfig } from "#shared/config/server.js";
import { OAuthProvider } from "#shared/config/oauth.js";
import { OAuthProviderError, OAuthUserInfoError, OAuthAccountAlreadyLinkedError } from "#shared/errors/index.js";

const config = getServerConfig();

// OAuth 프로바이더에서 사용자 정보 가져오기
export const fetchUserInfo = async (provider, accessToken) => {
  try {
    switch (provider) {
      case OAuthProvider.GOOGLE:
        return await fetchGoogleUserInfo(accessToken);
      case OAuthProvider.GITHUB:
        return await fetchGitHubUserInfo(accessToken);
      case OAuthProvider.FORTY_TWO:
        return await fetch42UserInfo(accessToken);
      default:
        throw new OAuthProviderError(provider);
    }
  } catch (error) {
    if (error instanceof OAuthProviderError || error instanceof OAuthUserInfoError) {
      throw error;
    }
    throw new OAuthUserInfoError(provider, error.message);
  }
};

// Google 사용자 정보 가져오기
const fetchGoogleUserInfo = async accessToken => {
  const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new OAuthUserInfoError("google", "Failed to fetch user info");
  }

  const data = await response.json();
  return {
    providerId: data.id,
    email: data.email,
    name: data.name,
    picture: data.picture,
    provider: OAuthProvider.GOOGLE,
  };
};

// GitHub 사용자 정보 가져오기
const fetchGitHubUserInfo = async accessToken => {
  // 기본 사용자 정보
  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!userResponse.ok) {
    throw new OAuthUserInfoError("github", "Failed to fetch user info");
  }

  const userData = await userResponse.json();

  // 이메일 정보 (별도 API 호출 필요)
  let email = userData.email;
  if (!email) {
    const emailResponse = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (emailResponse.ok) {
      const emails = await emailResponse.json();
      const primaryEmail = emails.find(e => e.primary && e.verified);
      email = primaryEmail?.email || emails[0]?.email;
    }
  }

  return {
    providerId: String(userData.id),
    email,
    name: userData.name || userData.login,
    picture: userData.avatar_url,
    username: userData.login,
    provider: OAuthProvider.GITHUB,
  };
};

// 42 사용자 정보 가져오기
const fetch42UserInfo = async accessToken => {
  const response = await fetch("https://api.intra.42.fr/v2/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new OAuthUserInfoError("42", "Failed to fetch user info");
  }

  const data = await response.json();
  return {
    providerId: String(data.id),
    email: data.email,
    name: data.displayname || data.login,
    picture: data.image?.link,
    username: data.login,
    provider: OAuthProvider.FORTY_TWO,
  };
};

// OAuth 로그인/회원가입 처리
export const handleOAuthLogin = async (provider, accessToken, prismaClient) => {
  const prisma = prismaClient;

  // 프로바이더에서 사용자 정보 가져오기
  const oauthUserInfo = await fetchUserInfo(provider, accessToken);

  // 기존 OAuth 계정 연동 확인
  let oauthAccount = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerId: {
        provider,
        providerId: oauthUserInfo.providerId,
      },
    },
    include: {
      user: true,
    },
  });

  let user;
  let isNewUser = false;

  if (oauthAccount) {
    // 기존 연동된 계정으로 로그인
    user = oauthAccount.user;

    // OAuth 계정 정보 업데이트
    await prisma.oAuthAccount.update({
      where: { id: oauthAccount.id },
      data: {
        accessToken,
        updatedAt: new Date(),
      },
    });
  } else {
    // 이메일로 기존 사용자 확인
    if (oauthUserInfo.email) {
      user = await prisma.user.findUnique({
        where: { email: oauthUserInfo.email },
      });
    }

    if (user) {
      // 기존 사용자에 OAuth 계정 연동
      oauthAccount = await prisma.oAuthAccount.create({
        data: {
          userId: user.id,
          provider,
          providerId: oauthUserInfo.providerId,
          accessToken,
          email: oauthUserInfo.email,
          name: oauthUserInfo.name,
          picture: oauthUserInfo.picture,
        },
      });
    } else {
      // 새 사용자 생성
      isNewUser = true;
      const username = await generateUniqueUsername(oauthUserInfo, prisma);

      user = await prisma.user.create({
        data: {
          email: oauthUserInfo.email || `${provider}_${oauthUserInfo.providerId}@oauth.local`,
          password: "", // OAuth 사용자는 비밀번호 없음
          username,
          nickname: oauthUserInfo.name || username,
          oauthAccounts: {
            create: {
              provider,
              providerId: oauthUserInfo.providerId,
              accessToken,
              email: oauthUserInfo.email,
              name: oauthUserInfo.name,
              picture: oauthUserInfo.picture,
            },
          },
        },
      });
    }
  }

  // JWT 토큰 생성
  const tokenPayload = generateTokenPayload(user);
  const refreshPayload = generateRefreshTokenPayload(user.id);

  const jwtAccessToken = jwtService.sign(tokenPayload, { expiresIn: config.jwt.accessExpiresIn });
  const refreshToken = jwtService.sign(refreshPayload, { expiresIn: config.jwt.refreshExpiresIn });

  const response = formatTokenResponse(jwtAccessToken, refreshToken, user);
  response.data.isNewUser = isNewUser;
  response.data.provider = provider;

  return response;
};

// 고유한 username 생성
const generateUniqueUsername = async (oauthUserInfo, prisma) => {
  let baseUsername = oauthUserInfo.username || oauthUserInfo.name?.replace(/[^a-zA-Z0-9_]/g, "") || "user";
  baseUsername = baseUsername.toLowerCase().slice(0, 15);

  let username = baseUsername;
  let counter = 1;

  while (true) {
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (!existingUser) {
      return username;
    }

    username = `${baseUsername}${counter}`;
    counter++;

    if (counter > 1000) {
      // 안전장치
      username = `${baseUsername}_${Date.now()}`;
      break;
    }
  }

  return username;
};

// 사용자 계정에 OAuth 연동
export const linkOAuthAccount = async (userId, provider, accessToken, prismaClient) => {
  const prisma = prismaClient;

  const oauthUserInfo = await fetchUserInfo(provider, accessToken);

  // 이미 다른 사용자에게 연동된 계정인지 확인
  const existingAccount = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerId: {
        provider,
        providerId: oauthUserInfo.providerId,
      },
    },
  });

  if (existingAccount && existingAccount.userId !== userId) {
    throw new OAuthAccountAlreadyLinkedError(provider);
  }

  if (existingAccount) {
    // 이미 연동된 계정 업데이트
    return prisma.oAuthAccount.update({
      where: { id: existingAccount.id },
      data: {
        accessToken,
        email: oauthUserInfo.email,
        name: oauthUserInfo.name,
        picture: oauthUserInfo.picture,
        updatedAt: new Date(),
      },
    });
  }

  // 새로운 연동 생성
  return prisma.oAuthAccount.create({
    data: {
      userId,
      provider,
      providerId: oauthUserInfo.providerId,
      accessToken,
      email: oauthUserInfo.email,
      name: oauthUserInfo.name,
      picture: oauthUserInfo.picture,
    },
  });
};

// OAuth 연동 해제
export const unlinkOAuthAccount = async (userId, provider, prismaClient) => {
  const prisma = prismaClient;

  // 사용자의 OAuth 계정 목록 확인
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      oauthAccounts: true,
    },
  });

  // 비밀번호가 없고 OAuth 계정이 하나뿐이면 연동 해제 불가
  if (!user.password && user.oauthAccounts.length <= 1) {
    throw new Error("Cannot unlink the only OAuth account without a password set");
  }

  const account = await prisma.oAuthAccount.findFirst({
    where: {
      userId,
      provider,
    },
  });

  if (!account) {
    throw new Error(`No ${provider} account linked`);
  }

  await prisma.oAuthAccount.delete({
    where: { id: account.id },
  });

  return { message: `${provider} account unlinked successfully` };
};

// 사용자의 연동된 OAuth 계정 목록 조회
export const getLinkedOAuthAccounts = async (userId, prismaClient) => {
  const prisma = prismaClient;

  const accounts = await prisma.oAuthAccount.findMany({
    where: { userId },
    select: {
      provider: true,
      email: true,
      name: true,
      picture: true,
      createdAt: true,
    },
  });

  return { data: { accounts } };
};
