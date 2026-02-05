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
    201: {
      description: "회원가입 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            user: {
              type: "object",
              properties: {
                id: { type: "integer" },
                email: { type: "string" },
                username: { type: "string" },
                nickname: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
              },
            },
            tokens: {
              type: "object",
              properties: {
                accessToken: { type: "string" },
                refreshToken: { type: "string" },
              },
            },
          },
        },
      },
    },
    400: {
      description: "잘못된 요청 (유효성 검사 실패)",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
        details: { type: "array" },
      },
    },
    409: {
      description: "이미 존재하는 사용자",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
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
    200: {
      description: "로그인 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            user: {
              type: "object",
              properties: {
                id: { type: "integer" },
                email: { type: "string" },
                username: { type: "string" },
                nickname: { type: "string" },
              },
            },
            tokens: {
              type: "object",
              properties: {
                accessToken: { type: "string" },
                refreshToken: { type: "string" },
              },
            },
          },
        },
      },
    },
    401: {
      description: "인증 실패",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
    400: {
      description: "잘못된 요청",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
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
    200: {
      description: "토큰 갱신 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            tokens: {
              type: "object",
              properties: {
                accessToken: { type: "string" },
                refreshToken: { type: "string" },
              },
            },
          },
        },
      },
    },
    401: {
      description: "유효하지 않은 리프레시 토큰",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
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
    200: {
      description: "프로필 수정 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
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
        },
      },
    },
    401: {
      description: "인증되지 않음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
    400: {
      description: "잘못된 요청",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

// 프로필 조회 요청 스키마
export const getProfileSchema = {
  description: "사용자 프로필 조회",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "프로필 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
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
        },
      },
    },
    401: {
      description: "인증되지 않음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

// 로그아웃 요청 스키마
export const signoutSchema = {
  description: "사용자 로그아웃",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "로그아웃 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
        },
      },
    },
    401: {
      description: "인증되지 않음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};
