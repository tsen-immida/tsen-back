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
