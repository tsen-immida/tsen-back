import { commonErrorResponses, createSuccessResponseSchema, createErrorResponse } from "#shared/dto/error.dto.js";

// OAuth 프로바이더 enum
const oauthProviderEnum = {
  type: "string",
  enum: ["google", "github", "42"],
  description: "OAuth 프로바이더",
};

// OAuth 계정 정보 스키마
const oauthAccountSchema = {
  type: "object",
  properties: {
    provider: oauthProviderEnum,
    email: { type: "string", nullable: true },
    name: { type: "string", nullable: true },
    picture: { type: "string", nullable: true },
    createdAt: { type: "string", format: "date-time" },
  },
};

// 사용자 정보 스키마
const userSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    email: { type: "string" },
    username: { type: "string" },
    nickname: { type: "string" },
  },
};

// 토큰 정보 스키마
const tokensSchema = {
  type: "object",
  properties: {
    accessToken: { type: "string" },
    refreshToken: { type: "string" },
  },
};

// Google OAuth 시작 스키마
export const googleOAuthStartSchema = {
  description: "Google OAuth 로그인 시작 (리다이렉트)",
  tags: ["OAuth"],
  response: {
    302: {
      description: "Google 로그인 페이지로 리다이렉트",
      type: "null",
    },
  },
};

// GitHub OAuth 시작 스키마
export const githubOAuthStartSchema = {
  description: "GitHub OAuth 로그인 시작 (리다이렉트)",
  tags: ["OAuth"],
  response: {
    302: {
      description: "GitHub 로그인 페이지로 리다이렉트",
      type: "null",
    },
  },
};

// 42 OAuth 시작 스키마
export const fortyTwoOAuthStartSchema = {
  description: "42 OAuth 로그인 시작 (리다이렉트)",
  tags: ["OAuth"],
  response: {
    302: {
      description: "42 로그인 페이지로 리다이렉트",
      type: "null",
    },
  },
};

// OAuth 콜백 스키마
export const oauthCallbackSchema = {
  description: "OAuth 콜백 처리",
  tags: ["OAuth"],
  querystring: {
    type: "object",
    properties: {
      code: { type: "string", description: "OAuth authorization code" },
      state: { type: "string", description: "OAuth state parameter" },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "OAuth 로그인 성공", {
      type: "object",
      properties: {
        user: userSchema,
        tokens: tokensSchema,
        expiresIn: { type: "integer", description: "액세스 토큰 만료 시간(초)" },
        isNewUser: { type: "boolean", description: "신규 가입 여부" },
        provider: oauthProviderEnum,
      },
    }),
    302: {
      description: "프론트엔드로 리다이렉트 (FRONTEND_URL 설정 시)",
      type: "null",
    },
    401: createErrorResponse(401, "OAuth 인증 실패", "OAUTH_FAILED", "OAuth authentication failed"),
  },
};

// 연동된 OAuth 계정 목록 조회 스키마
export const getLinkedAccountsSchema = {
  description: "연동된 OAuth 계정 목록 조회",
  tags: ["OAuth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: createSuccessResponseSchema(200, "연동 계정 목록 조회 성공", {
      type: "object",
      properties: {
        accounts: {
          type: "array",
          items: oauthAccountSchema,
        },
      },
    }),
    401: commonErrorResponses[401],
  },
};

// OAuth 연동 해제 스키마
export const unlinkAccountSchema = {
  description: "OAuth 계정 연동 해제",
  tags: ["OAuth"],
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["provider"],
    properties: {
      provider: oauthProviderEnum,
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "OAuth 연동 해제 성공", {
      type: "object",
      properties: {
        message: { type: "string" },
      },
    }),
    400: createErrorResponse(400, "연동 해제 실패", "UNLINK_FAILED", "Cannot unlink OAuth account"),
    401: commonErrorResponses[401],
    404: createErrorResponse(404, "연동된 계정 없음", "ACCOUNT_NOT_FOUND", "No linked account found"),
  },
};
