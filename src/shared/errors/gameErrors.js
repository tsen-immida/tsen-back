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

// 호환성을 위해 InvalidPasswordError도 추가
export class InvalidPasswordError extends GameRoomError {
  constructor() {
    super("Invalid room password", 403, "INVALID_PASSWORD");
  }
}

export class UserAlreadyInRoomError extends ConflictError {
  constructor(roomId) {
    super(`User is already in room ${roomId}`, "USER_ALREADY_IN_ROOM");
  }
}

// 호환성을 위해 별칭들 추가
export class RoomAlreadyJoinedError extends ConflictError {
  constructor() {
    super("User is already in this room", "ROOM_ALREADY_JOINED");
  }
}

export class RoomNotJoinedError extends NotFoundError {
  constructor() {
    super("User is not in this room", "ROOM_NOT_JOINED");
  }
}

export class RoomClosedError extends GameRoomError {
  constructor() {
    super("Game room is closed", 400, "ROOM_CLOSED");
  }
}

export class AlreadyInAnotherRoomError extends ConflictError {
  constructor() {
    super("User is already in another room", "ALREADY_IN_ANOTHER_ROOM");
  }
}

export class PlayerNotInRoomError extends NotFoundError {
  constructor(userId, roomId) {
    super(`Player ${userId} is not in room ${roomId}`, "PLAYER_NOT_IN_ROOM");
  }
}

export class NotRoomHostError extends GameRoomError {
  constructor() {
    super("Only room host can perform this action", 403, "NOT_ROOM_HOST");
  }
}

export class CannotLeaveAsHostError extends ConflictError {
  constructor() {
    super("Room host cannot leave until all players have left", "CANNOT_LEAVE_AS_HOST");
  }
}

export class HostCannotReadyError extends GameRoomError {
  constructor() {
    super("Room host cannot set ready status", 403, "HOST_CANNOT_READY");
  }
}

export class GameInProgressError extends ConflictError {
  constructor() {
    super("Game is currently in progress", "GAME_IN_PROGRESS");
  }
}

export class MaxRoomsExceededError extends ConflictError {
  constructor() {
    super("Maximum number of rooms per user exceeded", "MAX_ROOMS_EXCEEDED");
  }
}

// 게임 플레이 관련 에러들 (향후 확장용)
export class GamePlayError extends AppError {
  constructor(message, statusCode = 400, code = "GAME_PLAY_ERROR") {
    super(message, statusCode, code);
  }
}

export class InvalidMoveError extends GamePlayError {
  constructor(move) {
    super(`Invalid move: ${move}`, 400, "INVALID_MOVE");
  }
}

export class NotYourTurnError extends GamePlayError {
  constructor() {
    super("It is not your turn", 403, "NOT_YOUR_TURN");
  }
}

export class GameNotStartedError extends GamePlayError {
  constructor() {
    super("Game has not started yet", 400, "GAME_NOT_STARTED");
  }
}

export class GameAlreadyFinishedError extends GamePlayError {
  constructor() {
    super("Game has already finished", 400, "GAME_ALREADY_FINISHED");
  }
}
