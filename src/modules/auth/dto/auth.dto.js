import {
  commonErrorResponses,
  validationErrorResponse,
  createErrorResponse,
  createSuccessResponseSchema,
} from "#shared/dto/error.dto.js";

// 사용자 정보 스키마 (재사용)
const userSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    email: { type: "string" },
    username: { type: "string" },
    nickname: { type: "string" },
  },
};

// 토큰 정보 스키마 (재사용)
const tokensSchema = {
  type: "object",
  properties: {
    accessToken: { type: "string" },
    refreshToken: { type: "string" },
  },
};

// 회원가입 요청 스키마
export const signupSchema = {
  description: "사용자 회원가입",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["email", "password", "username", "nickname"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "이메일 주소",
      },
      password: {
        type: "string",
        minLength: 8,
        description: "비밀번호 (최소 8자)",
      },
      username: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        pattern: "^[a-zA-Z0-9_]+$",
        description: "사용자명 (영문, 숫자, 언더스코어만 허용)",
      },
      nickname: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        description: "닉네임",
      },
    },
  },
  response: {
    201: createSuccessResponseSchema(201, "회원가입 성공", {
      type: "object",
      properties: {
        user: userSchema,
        tokens: tokensSchema,
        expiresIn: { type: "integer", description: "액세스 토큰 만료 시간(초)" },
      },
    }),
    400: validationErrorResponse,
    409: createErrorResponse(409, "이미 존재하는 사용자", "USER_ALREADY_EXISTS", "User already exists"),
  },
};

// 로그인 요청 스키마
export const signinSchema = {
  description: "사용자 로그인",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "이메일 주소",
      },
      password: {
        type: "string",
        description: "비밀번호",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "로그인 성공", {
      type: "object",
      properties: {
        user: userSchema,
        tokens: tokensSchema,
        expiresIn: { type: "integer", description: "액세스 토큰 만료 시간(초)" },
      },
    }),
    401: {
      description: "인증 실패 또는 2FA 필요",
      oneOf: [
        createErrorResponse(401, "인증 실패", "INVALID_CREDENTIALS", "Invalid email or password"),
        {
          description: "2FA 인증 필요",
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            requiresTwoFactor: { type: "boolean", example: true },
            tempToken: {
              type: "string",
              description: "2FA 인증을 위한 임시 토큰",
            },
            message: { type: "string", example: "Two-factor authentication required" },
            code: { type: "string", example: "TWO_FACTOR_REQUIRED" },
            statusCode: { type: "integer", example: 401 },
          },
        },
      ],
    },
    400: commonErrorResponses[400],
  },
};

// 토큰 갱신 요청 스키마
export const refreshSchema = {
  description: "JWT 토큰 갱신",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["refreshToken"],
    properties: {
      refreshToken: {
        type: "string",
        description: "리프레시 토큰",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "토큰 갱신 성공", {
      type: "object",
      properties: {
        user: userSchema,
        tokens: tokensSchema,
        expiresIn: { type: "integer", description: "액세스 토큰 만료 시간(초)" },
      },
    }),
    401: createErrorResponse(
      401,
      "유효하지 않은 리프레시 토큰",
      "INVALID_REFRESH_TOKEN",
      "Invalid or expired refresh token",
    ),
  },
};

// 프로필 수정 요청 스키마
export const updateProfileSchema = {
  description: "사용자 프로필 수정",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    properties: {
      username: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        pattern: "^[a-zA-Z0-9_]+$",
        description: "사용자명 (영문, 숫자, 언더스코어만 허용)",
      },
      nickname: {
        type: "string",
        minLength: 2,
        maxLength: 20,
        description: "닉네임",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "프로필 수정 성공", {
      type: "object",
      properties: {
        user: {
          type: "object",
          properties: {
            id: { type: "integer" },
            email: { type: "string" },
            username: { type: "string" },
            nickname: { type: "string" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
      },
    }),
    401: commonErrorResponses[401],
    400: commonErrorResponses[400],
  },
};

// 프로필 조회 요청 스키마
export const getProfileSchema = {
  description: "사용자 프로필 조회",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: createSuccessResponseSchema(200, "프로필 조회 성공", {
      type: "object",
      properties: {
        user: {
          type: "object",
          properties: {
            id: { type: "integer" },
            email: { type: "string" },
            username: { type: "string" },
            nickname: { type: "string" },
            twoFactorEnabled: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
      },
    }),
    401: commonErrorResponses[401],
  },
};

// 로그아웃 요청 스키마
export const signoutSchema = {
  description: "사용자 로그아웃",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: createSuccessResponseSchema(200, "로그아웃 성공", {
      type: "null",
      nullable: true,
    }),
    401: commonErrorResponses[401],
  },
};

export const requestPasswordResetSchema = {
  description: "비밀번호 재설정 요청",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "비밀번호 재설정을 요청할 이메일 주소",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "비밀번호 재설정 요청 성공", {
      type: "object",
      properties: {
        message: { type: "string", example: "Password reset email sent if the email exists" },
      },
    }),
  },
};

export const resetPasswordSchema = {
  description: "비밀번호 재설정",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["token", "newPassword"],
    properties: {
      token: {
        type: "string",
        description: "비밀번호 재설정을 위한 토큰 (이메일로 발송된 토큰)",
      },
      newPassword: {
        type: "string",
        minLength: 8,
        description: "새로운 비밀번호 (최소 8자)",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "비밀번호 재설정 성공", {
      type: "object",
      properties: {
        message: { type: "string", example: "Password has been reset successfully" },
      },
    }),
    400: createErrorResponse(
      400,
      "유효하지 않은 토큰 또는 비밀번호",
      "INVALID_TOKEN_OR_PASSWORD",
      "Invalid token or password",
    ),
  },
};

export const newPassword = {
  description: "새 비밀번호 설정",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["currentPassword", "newPassword"],
    properties: {
      currentPassword: {
        type: "string",
      },
      newPassword: {
        type: "string",
        minLength: 8,
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "비밀번호 변경 성공", {
      type: "object",
      properties: {
        message: { type: "string", example: "Password changed successfully" },
      },
    }),
    401: commonErrorResponses[401],
    400: commonErrorResponses[400],
  },
};

// 회원탈퇴 요청 스키마
export const deleteUserSchema = {
  description: "회원탈퇴 (계정 삭제)",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: createSuccessResponseSchema(200, "회원탈퇴 성공", {
      type: "object",
      properties: {
        message: { type: "string", example: "User account has been deleted" },
      },
    }),
    401: commonErrorResponses[401],
  },
};
