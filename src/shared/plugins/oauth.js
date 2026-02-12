import oauthPlugin from "@fastify/oauth2";
import fp from "fastify-plugin";
import { getOAuthConfig } from "#shared/config/oauth.js";

async function oauth(fastify, opts) {
  const oauthConfig = getOAuthConfig();

  // Google OAuth2 등록
  if (oauthConfig.google.credentials.client.id) {
    await fastify.register(oauthPlugin, oauthConfig.google);
  }

  // GitHub OAuth2 등록
  if (oauthConfig.github.credentials.client.id) {
    await fastify.register(oauthPlugin, oauthConfig.github);
  }

  // 42 OAuth2 등록
  if (oauthConfig.fortyTwo.credentials.client.id) {
    await fastify.register(oauthPlugin, oauthConfig.fortyTwo);
  }
}

export default fp(oauth, {
  name: "oauth",
});
