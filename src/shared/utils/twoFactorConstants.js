// 2FA 관련 상수 정의
export const TWO_FACTOR_CONSTANTS = {
  SECRET_LENGTH: 32,
  BACKUP_CODES_COUNT: 10,
  TIME_WINDOW: 2,
  TOTP_TOKEN_LENGTH: 6,
  BACKUP_CODE_MIN_LENGTH: 8,
  SERVICE_NAME: "TSEN",
};

// 2FA 에러 메시지
export const TWO_FACTOR_MESSAGES = {
  SETUP_SUCCESS: "Scan the QR code with your authenticator app and verify with a token to enable 2FA",
  ENABLE_SUCCESS: "Two-factor authentication has been enabled successfully",
  DISABLE_SUCCESS: "Two-factor authentication has been disabled successfully",
  CODES_REGENERATED: "New backup codes have been generated",
  LOGIN_SUCCESS: "Two-factor authentication verified successfully",
  SETUP_REQUIRED: "2FA setup not initiated. Please start setup first.",
};
