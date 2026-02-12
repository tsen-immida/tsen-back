// 게임 모듈 에러 응답 스키마
import { commonErrorResponses, validationErrorResponse } from "../../../shared/dto/error.dto.js";

// 게임 룸 생성 에러 응답
export const createGameRoomErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  409: commonErrorResponses[409], // MAX_ROOMS_EXCEEDED
  500: commonErrorResponses[500],
};

// 게임 룸 목록 조회 에러 응답
export const gameRoomListErrorResponses = {
  400: validationErrorResponse,
  500: commonErrorResponses[500],
};

// 게임 룸 상세 조회 에러 응답
export const gameRoomDetailErrorResponses = {
  400: validationErrorResponse,
  404: commonErrorResponses[404], // ROOM_NOT_FOUND
  500: commonErrorResponses[500],
};

// 게임 룸 참가 에러 응답
export const joinGameRoomErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  403: commonErrorResponses[403], // ROOM_IS_FULL, ROOM_IS_CLOSED, WRONG_PASSWORD
  404: commonErrorResponses[404], // ROOM_NOT_FOUND
  409: commonErrorResponses[409], // USER_ALREADY_IN_ROOM
  500: commonErrorResponses[500],
};

// 게임 룸 나가기 에러 응답
export const leaveGameRoomErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  404: commonErrorResponses[404], // ROOM_NOT_FOUND, PLAYER_NOT_IN_ROOM
  500: commonErrorResponses[500],
};

// 준비 상태 토글 에러 응답
export const toggleReadyErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  403: commonErrorResponses[403], // HOST_CANNOT_READY
  404: commonErrorResponses[404], // ROOM_NOT_FOUND, PLAYER_NOT_IN_ROOM
  500: commonErrorResponses[500],
};

// 게임 시작 가능 여부 확인 에러 응답
export const checkGameStartErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  404: commonErrorResponses[404], // ROOM_NOT_FOUND
  500: commonErrorResponses[500],
};

// 매칭 셔플 에러 응답
export const shuffleMatchesErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  403: commonErrorResponses[403], // NOT_HOST
  404: commonErrorResponses[404], // ROOM_NOT_FOUND
  500: commonErrorResponses[500],
};

// 토너먼트 시작 에러 응답
export const startTournamentErrorResponses = {
  400: validationErrorResponse,
  401: commonErrorResponses[401],
  403: commonErrorResponses[403], // NOT_HOST, PLAYERS_NOT_READY
  404: commonErrorResponses[404], // ROOM_NOT_FOUND
  500: commonErrorResponses[500],
};
