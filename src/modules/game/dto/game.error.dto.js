// 게임 모듈 에러 스키마 정의

// 기본 에러 응답 스키마
export const baseErrorResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", const: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string" },
        message: { type: "string" },
        details: { type: "object" },
      },
    },
  },
};

// 유효성 검증 에러 스키마
export const validationErrorResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", const: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string", const: "VALIDATION_ERROR" },
        message: { type: "string" },
        details: {
          type: "object",
          properties: {
            field: { type: "string" },
            value: {},
            constraint: { type: "string" },
          },
        },
      },
    },
  },
};

// 인증 에러 스키마
export const authErrorResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", const: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string", const: "AUTH_ERROR" },
        message: { type: "string" },
      },
    },
  },
};

// 게임 룸 관련 공통 에러 응답 스키마
export const gameErrorResponseSchemas = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  403: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: [
              "ACCESS_DENIED",
              "ROOM_IS_FULL",
              "ROOM_IS_CLOSED",
              "WRONG_PASSWORD",
              "NOT_ROOM_HOST",
              "ALREADY_IN_ROOM",
            ],
          },
          message: { type: "string" },
        },
      },
    },
  },
  404: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["ROOM_NOT_FOUND", "USER_NOT_FOUND", "PLAYER_NOT_IN_ROOM"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  409: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["ROOM_ALREADY_EXISTS", "USER_ALREADY_IN_ROOM", "GAME_IN_PROGRESS", "CANNOT_LEAVE_AS_HOST"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  500: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: { type: "string", const: "INTERNAL_SERVER_ERROR" },
          message: { type: "string" },
        },
      },
    },
  },
};

// 게임 룸 생성 에러 스키마
export const createGameRoomErrorSchema = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  409: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["USER_ALREADY_IN_ROOM", "MAX_ROOMS_EXCEEDED"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  500: gameErrorResponseSchemas[500],
};

// 게임 룸 목록 조회 에러 스키마
export const gameRoomListErrorSchema = {
  400: validationErrorResponseSchema,
  500: gameErrorResponseSchemas[500],
};

// 게임 룸 상세 조회 에러 스키마
export const gameRoomDetailErrorSchema = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  404: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: { type: "string", const: "ROOM_NOT_FOUND" },
          message: { type: "string" },
        },
      },
    },
  },
  500: gameErrorResponseSchemas[500],
};

// 게임 룸 참가 에러 스키마
export const joinGameRoomErrorSchema = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  403: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["ROOM_IS_FULL", "ROOM_IS_CLOSED", "WRONG_PASSWORD"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  404: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: { type: "string", const: "ROOM_NOT_FOUND" },
          message: { type: "string" },
        },
      },
    },
  },
  409: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["USER_ALREADY_IN_ROOM", "ALREADY_IN_ANOTHER_ROOM"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  500: gameErrorResponseSchemas[500],
};

// 게임 룸 나가기 에러 스키마
export const leaveGameRoomErrorSchema = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  404: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["ROOM_NOT_FOUND", "PLAYER_NOT_IN_ROOM"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  409: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["CANNOT_LEAVE_AS_HOST", "GAME_IN_PROGRESS"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  500: gameErrorResponseSchemas[500],
};

// 게임 룸 준비 상태 토글 에러 스키마
export const toggleReadyErrorSchema = {
  400: validationErrorResponseSchema,
  401: authErrorResponseSchema,
  403: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["HOST_CANNOT_READY", "GAME_IN_PROGRESS"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  404: {
    type: "object",
    properties: {
      success: { type: "boolean", const: false },
      error: {
        type: "object",
        properties: {
          code: {
            type: "string",
            enum: ["ROOM_NOT_FOUND", "PLAYER_NOT_IN_ROOM"],
          },
          message: { type: "string" },
        },
      },
    },
  },
  500: gameErrorResponseSchemas[500],
};
