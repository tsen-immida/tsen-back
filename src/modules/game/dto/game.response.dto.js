// 게임 모듈 응답 스키마 정의
import { createSuccessResponseSchema } from "#shared/dto/error.dto.js";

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
    roomName: { type: "string" },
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
    roomName: { type: "string" },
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
    roomName: { type: "string" },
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

// 토너먼트 매치 스키마
const tournamentMatchSchema = {
  type: "object",
  properties: {
    matchId: { type: "integer" },
    round: { type: "integer" },
    player1: {
      type: "object",
      properties: {
        userId: { type: "integer" },
        nickname: { type: "string" },
        username: { type: "string" },
      },
    },
    player2: {
      type: ["object", "null"],
      properties: {
        userId: { type: "integer" },
        nickname: { type: "string" },
        username: { type: "string" },
      },
    },
    status: { type: "string", enum: ["pending", "bye", "completed"] },
  },
};

// 게임 룸 생성 응답 스키마
export const createGameRoomResponseSchema = {
  201: createSuccessResponseSchema(201, "게임 룸 생성 성공", {
    type: "object",
    properties: {
      room: gameRoomBasicSchema,
    },
  }),
};

// 게임 룸 목록 응답 스키마
export const gameRoomListResponseSchema = {
  200: createSuccessResponseSchema(200, "게임 룸 목록 조회 성공", {
    type: "object",
    properties: {
      rooms: {
        type: "array",
        items: gameRoomWithPlayersSchema,
      },
    },
  }),
};

// 게임 룸 상세 조회 응답 스키마
export const gameRoomDetailResponseSchema = {
  200: createSuccessResponseSchema(200, "게임 룸 상세 조회 성공", {
    type: "object",
    properties: {
      room: gameRoomFullDetailSchema,
    },
  }),
};

// 게임 룸 참가 응답 스키마
export const joinGameRoomResponseSchema = {
  200: createSuccessResponseSchema(200, "게임 룸 참가 성공", {
    type: "object",
    properties: {},
  }),
};

// 게임 룸 나가기 응답 스키마
export const leaveGameRoomResponseSchema = {
  200: createSuccessResponseSchema(200, "게임 룸 나가기 성공", {
    type: "object",
    properties: {},
  }),
};

// 게임 룸 준비 상태 토글 응답 스키마
export const toggleReadyResponseSchema = {
  200: createSuccessResponseSchema(200, "준비 상태 변경 성공", {
    type: "object",
    properties: {
      isReady: { type: "boolean" },
      userId: { type: "integer" },
      roomId: { type: "integer" },
    },
  }),
};

// 게임 시작 가능 여부 확인 응답 스키마
export const checkGameStartResponseSchema = {
  200: createSuccessResponseSchema(200, "게임 시작 가능 여부 확인 성공", {
    type: "object",
    properties: {
      canStart: { type: "boolean" },
      totalPlayers: { type: "integer" },
      readyPlayers: { type: "integer" },
      players: {
        type: "array",
        items: {
          type: "object",
          properties: {
            userId: { type: "integer" },
            roomId: { type: "integer" },
            isReady: { type: "boolean" },
            joinedAt: { type: "string" },
            user: userInfoSchema,
          },
        },
      },
      notReadyPlayers: {
        type: "array",
        items: {
          type: "object",
          properties: {
            userId: { type: "integer" },
            roomId: { type: "integer" },
            isReady: { type: "boolean" },
            joinedAt: { type: "string" },
            user: userInfoSchema,
          },
        },
      },
      reasons: {
        type: "array",
        items: {
          type: "string",
        },
      },
    },
  }),
};

// 매칭 셔플 응답 스키마
export const shuffleMatchesResponseSchema = {
  200: createSuccessResponseSchema(200, "매칭 셔플 성공", {
    type: "object",
    properties: {
      roomId: { type: "integer" },
      tournament: {
        type: "object",
        properties: {
          shuffledPlayers: {
            type: "array",
            items: {
              type: "object",
              properties: {
                userId: { type: "integer" },
                nickname: { type: "string" },
                username: { type: "string" },
              },
            },
          },
          matches: {
            type: "array",
            items: tournamentMatchSchema,
          },
          totalRounds: { type: "integer" },
          playersCount: { type: "integer" },
        },
      },
      message: { type: "string" },
      canReshuffle: { type: "boolean" },
    },
  }),
};

// 토너먼트 시작 응답 스키마
export const startTournamentResponseSchema = {
  200: createSuccessResponseSchema(200, "토너먼트 시작 성공", {
    type: "object",
    properties: {
      room: gameRoomFullDetailSchema,
      tournament: {
        type: "object",
        properties: {
          shuffledPlayers: {
            type: "array",
            items: {
              type: "object",
              properties: {
                userId: { type: "integer" },
                nickname: { type: "string" },
                username: { type: "string" },
              },
            },
          },
          matches: {
            type: "array",
            items: tournamentMatchSchema,
          },
          startedAt: { type: "string", format: "date-time" },
        },
      },
    },
  }),
};
