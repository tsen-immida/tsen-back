import jwt from "jsonwebtoken";

/**
 * 2FA 인증을 위한 임시 토큰 생성
 * @param {number} userId - 사용자 ID
 * @returns {string} 임시 토큰
 */
export const generateTempToken = userId => {
  const payload = {
    userId,
    type: "temp_2fa",
    timestamp: Date.now(),
  };

  // 임시 토큰은 10분간 유효
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "10m" });
};

/**
 * 임시 토큰 검증 및 디코드
 * @param {string} tempToken - 임시 토큰
 * @returns {object} 디코드된 페이로드
 */
export const verifyTempToken = tempToken => {
  try {
    const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);

    if (decoded.type !== "temp_2fa") {
      throw new Error("Invalid token type");
    }

    return decoded;
  } catch (error) {
    throw new Error("Invalid or expired temporary token");
  }
};
