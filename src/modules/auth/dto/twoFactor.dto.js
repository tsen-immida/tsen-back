import { commonErrorResponses, createErrorResponse } from "../../../shared/dto/error.dto.js";

// 2FA 토큰 검증 스키마
export const twoFactorTokenSchema = {
  description: "2FA 토큰 검증",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["token"],
    properties: {
      token: {
        type: "string",
        pattern: "^[0-9A-Z-]{6,9}$", // 6자리 숫자 또는 백업코드 형식
        description: "2FA 토큰 (6자리 숫자) 또는 백업 코드",
      },
    },
  },
  response: {
    200: {
      description: "토큰 검증 성공",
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
    400: {
      description: "잘못된 토큰",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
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

// 2FA 로그인 검증 스키마
export const twoFactorVerifySchema = {
  description: "2FA 로그인 시 토큰 검증 (임시 토큰 사용)",
  tags: ["Auth"],
  body: {
    type: "object",
    required: ["tempToken", "token"],
    properties: {
      tempToken: {
        type: "string",
        description: "로그인 시 발급받은 임시 토큰",
      },
      token: {
        type: "string",
        pattern: "^[0-9A-Z-]{6,9}$",
        description: "2FA 토큰 (6자리 숫자) 또는 백업 코드",
      },
    },
  },
  response: {
    200: {
      description: "2FA 로그인 검증 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            expiresIn: {
              type: "integer",
              description: "토큰 만료 시간(초)",
              example: 3600,
            },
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
            verified: {
              type: "boolean",
              description: "2FA 검증 완료 여부",
              example: true,
            },
            usedBackupCode: {
              type: "boolean",
              description: "백업 코드 사용 여부",
              example: false,
            },
          },
        },
      },
    },
    400: {
      description: "잘못된 토큰 또는 사용자 ID",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
    401: {
      description: "토큰 검증 실패",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

// 2FA 설정 시작 스키마 (QR 코드 생성)
export const twoFactorSetupSchema = {
  description: "2FA 설정 시작 (QR 코드 생성)",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "QR 코드 생성 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            qrCodeDataUrl: {
              type: "string",
              description: "QR 코드 이미지 데이터 URL",
            },
            secret: {
              type: "string",
              description: "백업용 시크릿 키",
            },
            backupCodes: {
              type: "array",
              items: { type: "string" },
              description: "백업 코드 목록",
            },
            message: {
              type: "string",
              description: "성공 메시지",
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
    409: {
      description: "이미 2FA가 활성화됨",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

// 백업 코드 재생성 스키마
export const regenerateBackupCodesSchema = {
  description: "2FA 백업 코드 재생성",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["token"],
    properties: {
      token: {
        type: "string",
        pattern: "^[0-9A-Z-]{6,9}$",
        description: "현재 2FA 토큰으로 본인 확인",
      },
    },
  },
  response: {
    200: {
      description: "백업 코드 재생성 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            backupCodes: {
              type: "array",
              items: { type: "string" },
              description: "새로운 백업 코드 목록",
            },
          },
        },
      },
    },
    400: {
      description: "잘못된 토큰",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
    401: {
      description: "인증되지 않음 또는 2FA가 활성화되지 않음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};
