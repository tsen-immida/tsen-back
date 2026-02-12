// OAuth 설정
export const getOAuthConfig = () => {
  const baseUrl = process.env.BASE_URL;

  return {
    google: {
      name: "googleOAuth2",
      scope: ["profile", "email"],
      credentials: {
        client: {
          id: process.env.GOOGLE_CLIENT_ID,
          secret: process.env.GOOGLE_CLIENT_SECRET,
        },
        auth: {
          authorizeHost: "https://accounts.google.com",
          authorizePath: "/o/oauth2/v2/auth",
          tokenHost: "https://oauth2.googleapis.com",
          tokenPath: "/token",
        },
      },
      startRedirectPath: "/v1/auth/oauth/google",
      callbackUri: `${baseUrl}/v1/auth/oauth/google/callback`,
      callbackUriParams: {
        access_type: "offline",
      },
    },
    github: {
      name: "githubOAuth2",
      scope: ["user:email", "read:user"],
      credentials: {
        client: {
          id: process.env.GITHUB_CLIENT_ID,
          secret: process.env.GITHUB_CLIENT_SECRET,
        },
        auth: {
          authorizeHost: "https://github.com",
          authorizePath: "/login/oauth/authorize",
          tokenHost: "https://github.com",
          tokenPath: "/login/oauth/access_token",
        },
      },
      startRedirectPath: "/v1/auth/oauth/github",
      callbackUri: `${baseUrl}/v1/auth/oauth/github/callback`,
    },
    fortyTwo: {
      name: "fortyTwoOAuth2",
      scope: ["public"],
      credentials: {
        client: {
          id: process.env.FORTYTWO_CLIENT_ID,
          secret: process.env.FORTYTWO_CLIENT_SECRET,
        },
        auth: {
          authorizeHost: "https://api.intra.42.fr",
          authorizePath: "/oauth/authorize",
          tokenHost: "https://api.intra.42.fr",
          tokenPath: "/oauth/token",
        },
      },
      startRedirectPath: "/v1/auth/oauth/42",
      callbackUri: `${baseUrl}/v1/auth/oauth/42/callback`,
    },
  };
};

// OAuth 프로바이더 타입
export const OAuthProvider = {
  GOOGLE: "google",
  GITHUB: "github",
  FORTY_TWO: "42",
};
