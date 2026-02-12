import * as oauthService from "#modules/auth/service/oauthService.js";
import { sendServiceResponse } from "#shared/index.js";
import { OAuthProvider } from "#shared/config/oauth.js";

// Google OAuth 콜백 처리
export const googleCallback = async (request, reply) => {
  try {
    const { token } = await request.server.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);
    const result = await oauthService.handleOAuthLogin(OAuthProvider.GOOGLE, token.access_token, request.server.prisma);
    return sendOAuthResponse(reply, result);
  } catch (error) {
    return handleOAuthError(reply, error, "google");
  }
};

// GitHub OAuth 콜백 처리
export const githubCallback = async (request, reply) => {
  try {
    const { token } = await request.server.githubOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);
    const result = await oauthService.handleOAuthLogin(OAuthProvider.GITHUB, token.access_token, request.server.prisma);
    return sendOAuthResponse(reply, result);
  } catch (error) {
    return handleOAuthError(reply, error, "github");
  }
};

// 42 OAuth 콜백 처리
export const fortyTwoCallback = async (request, reply) => {
  try {
    const { token } = await request.server.fortyTwoOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);
    const result = await oauthService.handleOAuthLogin(
      OAuthProvider.FORTY_TWO,
      token.access_token,
      request.server.prisma,
    );
    return sendOAuthResponse(reply, result);
  } catch (error) {
    return handleOAuthError(reply, error, "42");
  }
};

// 연동된 OAuth 계정 목록 조회
export const getLinkedAccounts = async (request, reply) => {
  const userId = request.user.userId;
  const result = await oauthService.getLinkedOAuthAccounts(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};

// OAuth 연동 해제
export const unlinkAccount = async (request, reply) => {
  const userId = request.user.userId;
  const { provider } = request.params;
  const result = await oauthService.unlinkOAuthAccount(userId, provider, request.server.prisma);
  return sendServiceResponse(reply, { data: result }, 200);
};

// OAuth 응답 처리 (클라이언트로 리다이렉트 또는 JSON 응답)
const sendOAuthResponse = (reply, result) => {
  const frontendUrl = process.env.FRONTEND_URL;

  if (frontendUrl) {
    // 프론트엔드가 있으면 리다이렉트
    const params = new URLSearchParams({
      accessToken: result.data.tokens.accessToken,
      refreshToken: result.data.tokens.refreshToken,
      isNewUser: result.data.isNewUser,
    });
    return reply.redirect(`${frontendUrl}/auth/oauth/callback?${params.toString()}`);
  }

  // API 응답
  return sendServiceResponse(reply, result, 200);
};

// OAuth 에러 처리
const handleOAuthError = (reply, error, provider) => {
  const frontendUrl = process.env.FRONTEND_URL;

  console.error(`OAuth ${provider} error:`, error);

  if (frontendUrl) {
    const params = new URLSearchParams({
      error: "oauth_failed",
      provider,
      message: error.message,
    });
    return reply.redirect(`${frontendUrl}/auth/oauth/error?${params.toString()}`);
  }

  reply.code(401).send({
    success: false,
    error: {
      code: "OAUTH_FAILED",
      message: `OAuth authentication with ${provider} failed`,
      details: error.message,
    },
  });
};
