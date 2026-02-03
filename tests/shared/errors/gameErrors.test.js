// 게임 에러 클래스 테스트
import { describe, it, expect } from "@jest/globals";
import {
  GameRoomError,
  RoomNotFoundError,
  RoomIsFullError,
  RoomIsClosedError,
  WrongPasswordError,
  UserAlreadyInRoomError,
  AlreadyInAnotherRoomError,
  PlayerNotInRoomError,
  NotRoomHostError,
  CannotLeaveAsHostError,
  HostCannotReadyError,
  GameInProgressError,
  MaxRoomsExceededError,
  GamePlayError,
  InvalidMoveError,
  NotYourTurnError,
  GameNotStartedError,
  GameAlreadyFinishedError,
} from "../../../src/shared/errors/gameErrors.js";

describe("Game Error Classes", () => {
  describe("GameRoomError (Base Class)", () => {
    it("기본 GameRoomError를 생성할 수 있어야 함", () => {
      const error = new GameRoomError("Test error message");

      expect(error.message).toBe("Test error message");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("GAME_ROOM_ERROR");
      expect(error.isOperational).toBe(true);
      expect(error.name).toBe("GameRoomError");
    });

    it("커스텀 statusCode와 code로 GameRoomError를 생성할 수 있어야 함", () => {
      const error = new GameRoomError("Custom error", 422, "CUSTOM_CODE");

      expect(error.statusCode).toBe(422);
      expect(error.code).toBe("CUSTOM_CODE");
    });
  });

  describe("Room-related Errors", () => {
    it("RoomNotFoundError를 올바르게 생성해야 함", () => {
      const roomId = 123;
      const error = new RoomNotFoundError(roomId);

      expect(error.message).toBe(`Game room with ID ${roomId} not found`);
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe("ROOM_NOT_FOUND");
      expect(error.name).toBe("RoomNotFoundError");
    });

    it("RoomIsFullError를 올바르게 생성해야 함", () => {
      const error = new RoomIsFullError();

      expect(error.message).toBe("Game room is full");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("ROOM_IS_FULL");
    });

    it("RoomIsClosedError를 올바르게 생성해야 함", () => {
      const error = new RoomIsClosedError();

      expect(error.message).toBe("Game room is closed");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("ROOM_IS_CLOSED");
    });

    it("WrongPasswordError를 올바르게 생성해야 함", () => {
      const error = new WrongPasswordError();

      expect(error.message).toBe("Wrong room password");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("WRONG_PASSWORD");
    });
  });

  describe("User-related Errors", () => {
    it("UserAlreadyInRoomError를 올바르게 생성해야 함", () => {
      const roomId = 123;
      const error = new UserAlreadyInRoomError(roomId);

      expect(error.message).toBe(`User is already in room ${roomId}`);
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("USER_ALREADY_IN_ROOM");
    });

    it("AlreadyInAnotherRoomError를 올바르게 생성해야 함", () => {
      const error = new AlreadyInAnotherRoomError();

      expect(error.message).toBe("User is already in another room");
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("ALREADY_IN_ANOTHER_ROOM");
    });

    it("PlayerNotInRoomError를 올바르게 생성해야 함", () => {
      const userId = 100;
      const roomId = 123;
      const error = new PlayerNotInRoomError(userId, roomId);

      expect(error.message).toBe(`Player ${userId} is not in room ${roomId}`);
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe("PLAYER_NOT_IN_ROOM");
    });
  });

  describe("Host-related Errors", () => {
    it("NotRoomHostError를 올바르게 생성해야 함", () => {
      const error = new NotRoomHostError();

      expect(error.message).toBe("Only room host can perform this action");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("NOT_ROOM_HOST");
    });

    it("CannotLeaveAsHostError를 올바르게 생성해야 함", () => {
      const error = new CannotLeaveAsHostError();

      expect(error.message).toBe("Room host cannot leave until all players have left");
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("CANNOT_LEAVE_AS_HOST");
    });

    it("HostCannotReadyError를 올바르게 생성해야 함", () => {
      const error = new HostCannotReadyError();

      expect(error.message).toBe("Room host cannot set ready status");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("HOST_CANNOT_READY");
    });
  });

  describe("Game State Errors", () => {
    it("GameInProgressError를 올바르게 생성해야 함", () => {
      const error = new GameInProgressError();

      expect(error.message).toBe("Game is currently in progress");
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("GAME_IN_PROGRESS");
    });

    it("MaxRoomsExceededError를 올바르게 생성해야 함", () => {
      const error = new MaxRoomsExceededError();

      expect(error.message).toBe("Maximum number of rooms per user exceeded");
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("MAX_ROOMS_EXCEEDED");
    });
  });

  describe("Game Play Errors (향후 확장)", () => {
    it("GamePlayError를 올바르게 생성해야 함", () => {
      const error = new GamePlayError("Test play error");

      expect(error.message).toBe("Test play error");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("GAME_PLAY_ERROR");
    });

    it("InvalidMoveError를 올바르게 생성해야 함", () => {
      const move = "invalid-move";
      const error = new InvalidMoveError(move);

      expect(error.message).toBe(`Invalid move: ${move}`);
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("INVALID_MOVE");
    });

    it("NotYourTurnError를 올바르게 생성해야 함", () => {
      const error = new NotYourTurnError();

      expect(error.message).toBe("It is not your turn");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("NOT_YOUR_TURN");
    });

    it("GameNotStartedError를 올바르게 생성해야 함", () => {
      const error = new GameNotStartedError();

      expect(error.message).toBe("Game has not started yet");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("GAME_NOT_STARTED");
    });

    it("GameAlreadyFinishedError를 올바르게 생성해야 함", () => {
      const error = new GameAlreadyFinishedError();

      expect(error.message).toBe("Game has already finished");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("GAME_ALREADY_FINISHED");
    });
  });

  describe("Error Inheritance", () => {
    it("모든 게임 관련 에러들이 Error를 상속해야 함", () => {
      const errors = [
        new GameRoomError("test"),
        new RoomNotFoundError(1),
        new RoomIsFullError(),
        new UserAlreadyInRoomError(1),
        new GamePlayError("test"),
        new InvalidMoveError("test"),
      ];

      errors.forEach(error => {
        expect(error).toBeInstanceOf(Error);
        expect(error.isOperational).toBe(true);
        expect(error.name).toBeTruthy();
        expect(error.message).toBeTruthy();
        expect(error.statusCode).toBeGreaterThan(0);
        expect(error.code).toBeTruthy();
      });
    });

    it("에러 스택 트레이스가 올바르게 설정되어야 함", () => {
      const error = new RoomNotFoundError(123);

      expect(error.stack).toBeTruthy();
      expect(error.stack).toContain("RoomNotFoundError");
    });
  });
});
