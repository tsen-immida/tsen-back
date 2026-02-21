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

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized", code = "UNAUTHORIZED") {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden", code = "FORBIDDEN") {
    super(message, 403, code);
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

// 2FA 관련 에러들
export class TwoFactorNotEnabledError extends ValidationError {
  constructor() {
    super("Two-factor authentication is not enabled", "TWO_FACTOR_NOT_ENABLED");
  }
}

export class TwoFactorAlreadyEnabledError extends ConflictError {
  constructor() {
    super("Two-factor authentication is already enabled", "TWO_FACTOR_ALREADY_ENABLED");
  }
}

export class InvalidTwoFactorTokenError extends AuthError {
  constructor() {
    super("Invalid two-factor authentication token", "INVALID_TWO_FACTOR_TOKEN");
  }
}

export class TwoFactorRequiredError extends AuthError {
  constructor(tempToken = null) {
    super("Two-factor authentication required", "TWO_FACTOR_REQUIRED");
    this.tempToken = tempToken;
  }
}

// 게임 관련 에러들을 별도 파일에서 import하여 re-export
export * from "./gameErrors.js";

// OAuth 관련 에러들
export class OAuthProviderError extends ValidationError {
  constructor(provider) {
    super(`Unsupported OAuth provider: ${provider}`, "UNSUPPORTED_OAUTH_PROVIDER");
  }
}

export class OAuthUserInfoError extends AppError {
  constructor(provider, details = "") {
    super(`Failed to fetch user info from ${provider}${details ? `: ${details}` : ""}`, 401, "OAUTH_USER_INFO_ERROR");
  }
}

export class OAuthAccountAlreadyLinkedError extends ConflictError {
  constructor(provider) {
    super(`This ${provider} account is already linked to another user`, "OAUTH_ACCOUNT_ALREADY_LINKED");
  }
}

export class OAuthAccountNotFoundError extends NotFoundError {
  constructor(provider) {
    super(`No ${provider} account linked`, "OAUTH_ACCOUNT_NOT_FOUND");
  }
}
