// 회원가입 요청 스키마
export const signupSchema = {
  body: {
    type: "object",
    required: ["email", "password", "username", "nickname"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 8 },
      username: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        pattern: "^[a-zA-Z0-9_]+$",
      },
      nickname: { type: "string", minLength: 2, maxLength: 20 },
    },
  },
};

// 로그인 요청 스키마
export const signinSchema = {
  body: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string" },
    },
  },
};

// 토큰 갱신 요청 스키마
export const refreshSchema = {
  body: {
    type: "object",
    required: ["refreshToken"],
    properties: {
      refreshToken: { type: "string" },
    },
  },
};

// 프로필 수정 요청 스키마
export const updateProfileSchema = {
  body: {
    type: "object",
    properties: {
      username: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        pattern: "^[a-zA-Z0-9_]+$",
      },
      nickname: { type: "string", minLength: 2, maxLength: 20 },
    },
  },
};
