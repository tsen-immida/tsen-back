// 게임 모듈 응답 스키마 정의

// 기본 성공 응답 스키마
export const basicSuccessResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean" },
    message: { type: "string" },
  },
};

// 사용자 정보 스키마 (재사용 가능)
export const userInfoSchema = {
  type: "object",
  properties: {
    nickname: { type: "string" },
    username: { type: "string" },
  },
};

// 게임 룸 기본 정보 스키마
export const gameRoomBasicSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    hostId: { type: "integer" },
    maxUser: { type: "integer" },
    isPublic: { type: "boolean" },
    isClosed: { type: "boolean" },
    createdAt: { type: "string" },
  },
};

// 게임 룸 상세 정보 스키마 (플레이어 수 포함)
export const gameRoomWithPlayersSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    hostId: { type: "integer" },
    maxUser: { type: "integer" },
    isPublic: { type: "boolean" },
    isClosed: { type: "boolean" },
    playerCount: { type: "integer" },
    host: userInfoSchema,
    createdAt: { type: "string" },
  },
};

// 게임 룸 완전한 상세 정보 스키마 (모든 플레이어 정보 포함)
export const gameRoomFullDetailSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    hostId: { type: "integer" },
    maxUser: { type: "integer" },
    isPublic: { type: "boolean" },
    isClosed: { type: "boolean" },
    playerCount: { type: "integer" },
    host: userInfoSchema,
    players: {
      type: "array",
      items: {
        type: "object",
        properties: {
          userId: { type: "integer" },
          isReady: { type: "boolean" },
          joinedAt: { type: "string" },
          user: userInfoSchema,
        },
      },
    },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
  },
};

// 페이지네이션 스키마
export const paginationSchema = {
  type: "object",
  properties: {
    page: { type: "integer" },
    limit: { type: "integer" },
    total: { type: "integer" },
    totalPages: { type: "integer" },
  },
};

// 게임 룸 생성 응답 스키마
export const createGameRoomResponseSchema = {
  200: {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "object",
        properties: {
          room: gameRoomBasicSchema,
        },
      },
    },
  },
};

// 게임 룸 목록 응답 스키마
export const gameRoomListResponseSchema = {
  200: {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "object",
        properties: {
          rooms: {
            type: "array",
            items: gameRoomWithPlayersSchema,
          },
          pagination: paginationSchema,
        },
      },
    },
  },
};

// 게임 룸 상세 조회 응답 스키마
export const gameRoomDetailResponseSchema = {
  200: {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "object",
        properties: {
          room: gameRoomFullDetailSchema,
        },
      },
    },
  },
};

// 게임 룸 참가 응답 스키마
export const joinGameRoomResponseSchema = {
  200: basicSuccessResponseSchema,
};

// 게임 룸 나가기 응답 스키마
export const leaveGameRoomResponseSchema = {
  200: basicSuccessResponseSchema,
};

// 게임 룸 준비 상태 토글 응답 스키마
export const toggleReadyResponseSchema = {
  200: {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "object",
        properties: {
          isReady: { type: "boolean" },
        },
      },
    },
  },
};
