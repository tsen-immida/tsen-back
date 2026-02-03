// 2FA 토큰 검증 스키마
export const twoFactorTokenSchema = {
  body: {
    type: "object",
    required: ["token"],
    properties: {
      token: {
        type: "string",
        pattern: "^[0-9A-Z-]{6,9}$", // 6자리 숫자 또는 백업코드 형식
      },
    },
  },
};

// 2FA 로그인 검증 스키마
export const twoFactorVerifySchema = {
  body: {
    type: "object",
    required: ["userId", "token"],
    properties: {
      userId: {
        type: "integer",
        minimum: 1,
      },
      token: {
        type: "string",
        pattern: "^[0-9A-Z-]{6,9}$",
      },
    },
  },
};
