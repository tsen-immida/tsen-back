import * as oauthController from "./controller/oauthController.js";
import {
  googleOAuthStartSchema,
  githubOAuthStartSchema,
  fortyTwoOAuthStartSchema,
  oauthCallbackSchema,
  getLinkedAccountsSchema,
  unlinkAccountSchema,
} from "./dto/oauth.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function oauthRoutes(fastify, options) {
  // Google OAuth 시작: GET /v1/auth/oauth/google
  fastify.get("/google", { schema: googleOAuthStartSchema }, async (request, reply) => {
    // Fastify OAuth2 플러그인에서 자동 리다이렉트
    return reply.redirect(fastify.googleOAuth2.getAuthorizeUrl());
  });

  // GitHub OAuth 시작: GET /v1/auth/oauth/github
  fastify.get("/github", { schema: githubOAuthStartSchema }, async (request, reply) => {
    return reply.redirect(fastify.githubOAuth2.getAuthorizeUrl());
  });

  // 42 OAuth 시작: GET /v1/auth/oauth/42
  fastify.get("/42", { schema: fortyTwoOAuthStartSchema }, async (request, reply) => {
    return reply.redirect(fastify.fortyTwoOAuth2.getAuthorizeUrl());
  });

  // Google OAuth 콜백: GET /v1/auth/oauth/google/callback
  fastify.get("/google/callback", { schema: oauthCallbackSchema }, oauthController.googleCallback);

  // GitHub OAuth 콜백: GET /v1/auth/oauth/github/callback
  fastify.get("/github/callback", { schema: oauthCallbackSchema }, oauthController.githubCallback);

  // 42 OAuth 콜백: GET /v1/auth/oauth/42/callback
  fastify.get("/42/callback", { schema: oauthCallbackSchema }, oauthController.fortyTwoCallback);

  // 연동된 OAuth 계정 목록 조회: GET /v1/auth/oauth/accounts
  fastify.get(
    "/accounts",
    { schema: getLinkedAccountsSchema, preHandler: authenticateToken },
    oauthController.getLinkedAccounts,
  );

  // OAuth 연동 해제: DELETE /v1/auth/oauth/:provider
  fastify.delete(
    "/:provider",
    { schema: unlinkAccountSchema, preHandler: authenticateToken },
    oauthController.unlinkAccount,
  );
}
