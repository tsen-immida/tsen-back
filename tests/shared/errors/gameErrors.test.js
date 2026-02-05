// 게임 에러 클래스 테스트
import { describe, it, expect } from "@jest/globals";
import {
  GameRoomError,
  RoomNotFoundError,
  RoomIsFullError,
  RoomIsClosedError,
  WrongPasswordError,
  UserAlreadyInRoomError,
  PlayerNotInRoomError,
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
      expect(error.name).toBe("RoomIsFullError");
    });

    it("RoomIsClosedError를 올바르게 생성해야 함", () => {
      const error = new RoomIsClosedError();

      expect(error.message).toBe("Game room is closed");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("ROOM_IS_CLOSED");
      expect(error.name).toBe("RoomIsClosedError");
    });

    it("WrongPasswordError를 올바르게 생성해야 함", () => {
      const error = new WrongPasswordError();

      expect(error.message).toBe("Wrong room password");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("WRONG_PASSWORD");
      expect(error.name).toBe("WrongPasswordError");
    });
  });

  describe("Player-related Errors", () => {
    it("UserAlreadyInRoomError를 올바르게 생성해야 함", () => {
      const roomId = 456;
      const error = new UserAlreadyInRoomError(roomId);

      expect(error.message).toBe(`User is already in room ${roomId}`);
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("USER_ALREADY_IN_ROOM");
      expect(error.name).toBe("UserAlreadyInRoomError");
    });

    it("PlayerNotInRoomError를 올바르게 생성해야 함", () => {
      const userId = 789;
      const roomId = 101;
      const error = new PlayerNotInRoomError(userId, roomId);

      expect(error.message).toBe(`Player ${userId} is not in room ${roomId}`);
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe("PLAYER_NOT_IN_ROOM");
      expect(error.name).toBe("PlayerNotInRoomError");
    });
  });

  describe("Error Inheritance", () => {
    it("모든 에러가 Error를 상속해야 함", () => {
      const errors = [
        new GameRoomError("test"),
        new RoomNotFoundError(1),
        new RoomIsFullError(),
        new RoomIsClosedError(),
        new WrongPasswordError(),
        new UserAlreadyInRoomError(1),
        new PlayerNotInRoomError(1, 1),
      ];

      errors.forEach(error => {
        expect(error).toBeInstanceOf(Error);
        expect(error.isOperational).toBe(true);
      });
    });
  });
});
