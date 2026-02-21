import speakeasy from "speakeasy";
import QRCode from "qrcode";
import crypto from "crypto";
import { TWO_FACTOR_CONSTANTS } from "./twoFactorConstants.js";

// 암호화 관련 상수
const RAW_KEY = process.env.TWO_FACTOR_ENCRYPTION_KEY;
if (!RAW_KEY || RAW_KEY === "your-encryption-key-change-this") {
  throw new Error("FATAL: TWO_FACTOR_ENCRYPTION_KEY is missing or insecure.");
}

const ENCRYPTION_KEY = crypto.createHash("sha256").update(RAW_KEY).digest();
const ALGORITHM = "aes-256-cbc";

/**
 * 2FA 비밀 키 생성
 * @param {string} userEmail - 사용자 이메일
 * @param {string} serviceName - 서비스 이름
 * @returns {Object} secret 정보
 */
export const generateTwoFactorSecret = (userEmail, serviceName = TWO_FACTOR_CONSTANTS.SERVICE_NAME) => {
  const secret = speakeasy.generateSecret({
    name: userEmail,
    issuer: serviceName,
    length: TWO_FACTOR_CONSTANTS.SECRET_LENGTH,
  });

  return {
    secret: secret.base32,
    otpauthUrl: secret.otpauth_url,
  };
};

/**
 * QR 코드 생성
 * @param {string} otpauthUrl - OTP auth URL
 * @returns {Promise<string>} QR 코드 데이터 URL
 */
export const generateQRCode = async otpauthUrl => {
  try {
    const qrCodeDataURL = await QRCode.toDataURL(otpauthUrl);
    return qrCodeDataURL;
  } catch (error) {
    throw new Error("Failed to generate QR code");
  }
};

/**
 * TOTP 토큰 검증
 * @param {string} token - 사용자가 입력한 6자리 토큰
 * @param {string} secret - 저장된 비밀키
 * @param {number} window - 허용 시간 윈도우
 * @returns {boolean} 검증 결과
 */
export const verifyTwoFactorToken = (token, secret, window = TWO_FACTOR_CONSTANTS.TIME_WINDOW) => {
  try {
    const result = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token,
      window,
    });

    return result;
  } catch (error) {
    console.error("TOTP verification failed:", error.message);
    return false;
  }
};

/**
 * 백업 코드 생성
 * @param {number} count - 생성할 백업 코드 개수
 * @returns {string[]} 백업 코드 배열
 */
export const generateBackupCodes = (count = TWO_FACTOR_CONSTANTS.BACKUP_CODES_COUNT) => {
  const codes = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(`${code.slice(0, 4)}-${code.slice(4, 8)}`);
  }
  return codes;
};

/**
 * 백업 코드 검증
 * @param {string} inputCode - 사용자가 입력한 백업 코드
 * @param {string[]} storedCodes - 저장된 백업 코드 배열
 * @returns {Object} 검증 결과와 남은 코드들
 */
export const verifyBackupCode = (inputCode, storedCodes) => {
  const normalizedInput = inputCode.replace(/[-\s]/g, "").toLowerCase();
  const index = storedCodes.findIndex(code => code.replace(/[-\s]/g, "").toLowerCase() === normalizedInput);

  if (index === -1) {
    return { isValid: false, remainingCodes: storedCodes };
  }

  const remainingCodes = storedCodes.filter((_, i) => i !== index);
  return { isValid: true, remainingCodes };
};

/**
 * 비밀키 암호화
 * @param {string} secret - 암호화할 비밀키
 * @returns {string} 암호화된 데이터
 */
export const encryptSecret = secret => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(secret, "utf8", "hex");
  encrypted += cipher.final("hex");

  return iv.toString("hex") + ":" + encrypted;
};

/**
 * 비밀키 복호화
 * @param {string} encryptedSecret - 암호화된 비밀키
 * @returns {string} 복호화된 데이터
 */
export const decryptSecret = encryptedSecret => {
  const textParts = encryptedSecret.split(":");
  const iv = Buffer.from(textParts.shift(), "hex");
  const encryptedData = textParts.join(":");

  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encryptedData, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
};
