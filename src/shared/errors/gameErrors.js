// 게임 모듈 특화 에러 클래스들

// 기본 에러 클래스들을 직접 정의하여 순환 참조 방지
class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ConflictError extends AppError {
  constructor(message, code) {
    super(message, 409, code);
  }
}

class NotFoundError extends AppError {
  constructor(message, code) {
    super(message, 404, code);
  }
}

// 게임 룸 관련 에러들
export class GameRoomError extends AppError {
  constructor(message, statusCode = 400, code = "GAME_ROOM_ERROR") {
    super(message, statusCode, code);
  }
}

export class RoomNotFoundError extends NotFoundError {
  constructor(roomId) {
    super(`Game room with ID ${roomId} not found`, "ROOM_NOT_FOUND");
  }
}

export class RoomIsFullError extends GameRoomError {
  constructor() {
    super("Game room is full", 403, "ROOM_IS_FULL");
  }
}

export class RoomIsClosedError extends GameRoomError {
  constructor() {
    super("Game room is closed", 403, "ROOM_IS_CLOSED");
  }
}

export class WrongPasswordError extends GameRoomError {
  constructor() {
    super("Wrong room password", 403, "WRONG_PASSWORD");
  }
}

export class UserAlreadyInRoomError extends ConflictError {
  constructor(roomId) {
    super(`User is already in room ${roomId}`, "USER_ALREADY_IN_ROOM");
  }
}

export class PlayerNotInRoomError extends NotFoundError {
  constructor(userId, roomId) {
    super(`Player ${userId} is not in room ${roomId}`, "PLAYER_NOT_IN_ROOM");
  }
}
