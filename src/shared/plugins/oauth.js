import fastifyOauth2 from "@fastify/oauth2";
import fp from "fastify-plugin";
import { getOAuthConfig } from "#shared/config/oauth.js";

async function oauth(fastify, opts) {
  const oauthConfig = getOAuthConfig();

  // Google OAuth2 등록
  if (oauthConfig.google.credentials.client.id) {
    await fastify.register(fastifyOauth2, {
      ...oauthConfig.google,
      name: oauthConfig.google.name || "googleOAuth2",
    });
  }

  // GitHub OAuth2 등록
  if (oauthConfig.github.credentials.client.id) {
    await fastify.register(fastifyOauth2, {
      ...oauthConfig.github,
      name: oauthConfig.github.name || "githubOAuth2",
    });
  }

  // 42 OAuth2 등록
  if (oauthConfig.fortyTwo.credentials.client.id) {
    await fastify.register(fastifyOauth2, {
      ...oauthConfig.fortyTwo,
      name: oauthConfig.fortyTwo.name || "fortyTwoOAuth2",
    });
  }
}

export default fp(oauth, {
  name: "oauth",
});
