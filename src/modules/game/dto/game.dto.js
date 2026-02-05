// 게임 모듈 통합 스키마 정의
// 분리된 스키마들을 조합하여 최종 API 스키마 생성

import {
  createGameRoomRequestSchema,
  gameRoomListRequestSchema,
  gameRoomDetailRequestSchema,
  joinGameRoomRequestSchema,
  leaveGameRoomRequestSchema,
  toggleReadyRequestSchema,
} from "./game.request.dto.js";

import {
  createGameRoomResponseSchema,
  gameRoomListResponseSchema,
  gameRoomDetailResponseSchema,
  joinGameRoomResponseSchema,
  leaveGameRoomResponseSchema,
  toggleReadyResponseSchema,
} from "./game.response.dto.js";

import {
  createGameRoomErrorSchema,
  gameRoomListErrorSchema,
  gameRoomDetailErrorSchema,
  joinGameRoomErrorSchema,
  leaveGameRoomErrorSchema,
  toggleReadyErrorSchema,
} from "./game.error.dto.js";

// 게임 룸 생성 스키마 (요청 + 응답 + 에러)
export const createGameRoomSchema = {
  description: "게임 룸 생성",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...createGameRoomRequestSchema,
  response: {
    ...createGameRoomResponseSchema,
    ...createGameRoomErrorSchema,
  },
};

// 게임 룸 목록 조회 스키마 (요청 + 응답 + 에러)
export const gameRoomListSchema = {
  description: "게임 룸 목록 조회",
  tags: ["Game"],
  ...gameRoomListRequestSchema,
  response: {
    ...gameRoomListResponseSchema,
    ...gameRoomListErrorSchema,
  },
};

// 게임 룸 상세 조회 스키마 (요청 + 응답 + 에러)
export const gameRoomDetailSchema = {
  description: "게임 룸 상세 조회",
  tags: ["Game"],
  ...gameRoomDetailRequestSchema,
  response: {
    ...gameRoomDetailResponseSchema,
    ...gameRoomDetailErrorSchema,
  },
};

// 게임 룸 참가 스키마 (요청 + 응답 + 에러)
export const joinGameRoomSchema = {
  description: "게임 룸 참가",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...joinGameRoomRequestSchema,
  response: {
    ...joinGameRoomResponseSchema,
    ...joinGameRoomErrorSchema,
  },
};

// 게임 룸 나가기 스키마 (요청 + 응답 + 에러)
export const leaveGameRoomSchema = {
  description: "게임 룸 나가기",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...leaveGameRoomRequestSchema,
  response: {
    ...leaveGameRoomResponseSchema,
    ...leaveGameRoomErrorSchema,
  },
};

// 게임 룸 준비 상태 토글 스키마 (요청 + 응답 + 에러)
export const toggleReadySchema = {
  description: "게임 준비 상태 토글",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...toggleReadyRequestSchema,
  response: {
    ...toggleReadyResponseSchema,
    ...toggleReadyErrorSchema,
  },
};

// 스키마 export (옵션)
export {
  // Request schemas
  createGameRoomRequestSchema,
  gameRoomListRequestSchema,
  gameRoomDetailRequestSchema,
  joinGameRoomRequestSchema,
  leaveGameRoomRequestSchema,
  toggleReadyRequestSchema,

  // Response schemas
  createGameRoomResponseSchema,
  gameRoomListResponseSchema,
  gameRoomDetailResponseSchema,
  joinGameRoomResponseSchema,
  leaveGameRoomResponseSchema,
  toggleReadyResponseSchema,

  // Error schemas
  createGameRoomErrorSchema,
  gameRoomListErrorSchema,
  gameRoomDetailErrorSchema,
  joinGameRoomErrorSchema,
  leaveGameRoomErrorSchema,
  toggleReadyErrorSchema,
};
