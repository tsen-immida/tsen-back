// 게임 모듈 통합 스키마 정의
// 분리된 스키마들을 조합하여 최종 API 스키마 생성

import {
  createGameRoomRequestSchema,
  gameRoomListRequestSchema,
  gameRoomDetailRequestSchema,
  joinGameRoomRequestSchema,
  leaveGameRoomRequestSchema,
  toggleReadyRequestSchema,
  checkGameStartRequestSchema,
  shuffleMatchesRequestSchema,
  startTournamentRequestSchema,
} from "./game.request.dto.js";

import {
  createGameRoomResponseSchema,
  gameRoomListResponseSchema,
  gameRoomDetailResponseSchema,
  joinGameRoomResponseSchema,
  leaveGameRoomResponseSchema,
  toggleReadyResponseSchema,
  checkGameStartResponseSchema,
  shuffleMatchesResponseSchema,
  startTournamentResponseSchema,
} from "./game.response.dto.js";

import {
  createGameRoomErrorResponses,
  gameRoomListErrorResponses,
  gameRoomDetailErrorResponses,
  joinGameRoomErrorResponses,
  leaveGameRoomErrorResponses,
  toggleReadyErrorResponses,
  checkGameStartErrorResponses,
  shuffleMatchesErrorResponses,
  startTournamentErrorResponses,
} from "./game.error.dto.js";

// 게임 룸 생성 스키마 (요청 + 응답 + 에러)
export const createGameRoomSchema = {
  description: "게임 룸 생성",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...createGameRoomRequestSchema,
  response: {
    ...createGameRoomResponseSchema,
    ...createGameRoomErrorResponses,
  },
};

// 게임 룸 목록 조회 스키마 (요청 + 응답 + 에러)
export const gameRoomListSchema = {
  description: "게임 룸 목록 조회",
  tags: ["Game"],
  ...gameRoomListRequestSchema,
  response: {
    ...gameRoomListResponseSchema,
    ...gameRoomListErrorResponses,
  },
};

// 게임 룸 상세 조회 스키마 (요청 + 응답 + 에러)
export const gameRoomDetailSchema = {
  description: "게임 룸 상세 조회",
  tags: ["Game"],
  ...gameRoomDetailRequestSchema,
  response: {
    ...gameRoomDetailResponseSchema,
    ...gameRoomDetailErrorResponses,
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
    ...joinGameRoomErrorResponses,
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
    ...leaveGameRoomErrorResponses,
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
    ...toggleReadyErrorResponses,
  },
};

// 게임 시작 가능 여부 확인 스키마
export const checkGameStartSchema = {
  description: "게임 시작 가능 여부 확인",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...checkGameStartRequestSchema,
  response: {
    ...checkGameStartResponseSchema,
    ...checkGameStartErrorResponses,
  },
};

// 매칭 셔플 스키마
export const shuffleMatchesSchema = {
  description: "매칭 셔플 (미리보기)",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...shuffleMatchesRequestSchema,
  response: {
    ...shuffleMatchesResponseSchema,
    ...shuffleMatchesErrorResponses,
  },
};

// 토너먼트 시작 스키마
export const startTournamentSchema = {
  description: "토너먼트 시작",
  tags: ["Game"],
  security: [{ bearerAuth: [] }],
  ...startTournamentRequestSchema,
  response: {
    ...startTournamentResponseSchema,
    ...startTournamentErrorResponses,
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
  checkGameStartRequestSchema,
  startTournamentRequestSchema,

  // Response schemas
  createGameRoomResponseSchema,
  gameRoomListResponseSchema,
  gameRoomDetailResponseSchema,
  joinGameRoomResponseSchema,
  leaveGameRoomResponseSchema,
  toggleReadyResponseSchema,
  checkGameStartResponseSchema,
  startTournamentResponseSchema,

  // Error schemas
  createGameRoomErrorResponses,
  gameRoomListErrorResponses,
  gameRoomDetailErrorResponses,
  joinGameRoomErrorResponses,
  leaveGameRoomErrorResponses,
  toggleReadyErrorResponses,
  checkGameStartErrorResponses,
  startTournamentErrorResponses,
};
