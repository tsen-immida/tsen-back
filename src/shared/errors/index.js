// 커스텀 에러 클래스들
export class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true; // 운영 환경에서 처리 가능한 에러임을 표시

    Error.captureStackTrace(this, this.constructor);
  }
}

// 인증 관련 에러들
export class AuthError extends AppError {
  constructor(message, code) {
    super(message, 401, code);
  }
}

export class ValidationError extends AppError {
  constructor(message, code) {
    super(message, 400, code);
  }
}

export class ConflictError extends AppError {
  constructor(message, code) {
    super(message, 409, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message, code) {
    super(message, 404, code);
  }
}

// 구체적인 에러들
export class EmailAlreadyExistsError extends ConflictError {
  constructor() {
    super("Email already exists", "EMAIL_ALREADY_EXISTS");
  }
}

export class UsernameAlreadyExistsError extends ConflictError {
  constructor() {
    super("Username already exists", "USERNAME_ALREADY_EXISTS");
  }
}

export class NicknameAlreadyExistsError extends ConflictError {
  constructor() {
    super("Nickname already exists", "NICKNAME_ALREADY_EXISTS");
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super("User not found", "USER_NOT_FOUND");
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor() {
    super("Invalid email or password", "INVALID_CREDENTIALS");
  }
}

export class InvalidRefreshTokenError extends AuthError {
  constructor() {
    super("Invalid refresh token", "INVALID_REFRESH_TOKEN");
  }
}

export class InvalidTokenTypeError extends AuthError {
  constructor() {
    super("Invalid token type", "INVALID_TOKEN_TYPE");
  }
}

export class NoChangesProvidedError extends ValidationError {
  constructor() {
    super("No changes provided", "NO_CHANGES_PROVIDED");
  }
}
