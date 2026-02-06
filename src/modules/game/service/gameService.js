/**
 * Game Service - 통합 게임 서비스
 * 각 도메인별 서비스들을 조합하여 사용
 */

// 도메인별 서비스 import
export * from "./roomService.js";
export * from "./playerService.js";
export * from "./tournamentService.js";
export * from "./websocketEventService.js";

// 레거시 호환성을 위한 re-export (기존 코드와의 호환성 유지)
export { createGameRoom, getGameRoomList, getGameRoomDetail, getUserCurrentRoom } from "./roomService.js";

export { joinGameRoom, leaveGameRoom, toggleReady, getRoomPlayers } from "./playerService.js";

export { checkGameStartReady, startTournament, getTournamentStatus } from "./tournamentService.js";
