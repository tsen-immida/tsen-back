/**
 * 공통 유틸리티 함수들
 * 프로젝트 전반에서 사용되는 헬퍼 함수들을 모아둡니다.
 */

/**
 * 환경 변수 검증
 * @param {Array<string>} requiredVars - 필수 환경 변수 목록
 * @returns {Object} 검증 결과
 */
export function validateEnvironmentVariables(requiredVars) {
  const missing = [];
  const present = [];

  for (const varName of requiredVars) {
    if (process.env[varName]) {
      present.push(varName);
    } else {
      missing.push(varName);
    }
  }

  return {
    isValid: missing.length === 0,
    missing,
    present,
  };
}

/**
 * 안전한 JSON 파싱
 * @param {string} jsonString - JSON 문자열
 * @param {*} defaultValue - 파싱 실패 시 기본값
 * @returns {*} 파싱 결과 또는 기본값
 */
export function safeJsonParse(jsonString, defaultValue = null) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    return defaultValue;
  }
}

/**
 * 문자열에서 숫자만 추출
 * @param {string} str - 입력 문자열
 * @returns {string} 숫자만 포함된 문자열
 */
export function extractNumbers(str) {
  return str ? str.replace(/\D/g, "") : "";
}

/**
 * 객체에서 null/undefined 값 제거
 * @param {Object} obj - 입력 객체
 * @returns {Object} 정리된 객체
 */
export function removeNullValues(obj) {
  const cleaned = {};

  for (const [key, value] of Object.entries(obj)) {
    if (value !== null && value !== undefined) {
      if (typeof value === "object" && !Array.isArray(value)) {
        const cleanedNested = removeNullValues(value);
        if (Object.keys(cleanedNested).length > 0) {
          cleaned[key] = cleanedNested;
        }
      } else {
        cleaned[key] = value;
      }
    }
  }

  return cleaned;
}

/**
 * 딜레이 함수 (Promise 기반)
 * @param {number} ms - 딜레이 시간 (밀리초)
 * @returns {Promise} 딜레이 Promise
 */
export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 배열을 청크로 나누기
 * @param {Array} array - 입력 배열
 * @param {number} size - 청크 크기
 * @returns {Array} 청크 배열들의 배열
 */
export function chunkArray(array, size) {
  if (!Array.isArray(array) || size <= 0) {
    return [];
  }

  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }

  return chunks;
}

/**
 * 문자열을 안전한 파일명으로 변환
 * @param {string} filename - 원본 파일명
 * @returns {string} 안전한 파일명
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9\-_.]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_|_$/g, "");
}

/**
 * UUID v4 형식 검증
 * @param {string} uuid - 검증할 UUID
 * @returns {boolean} 유효성 여부
 */
export function isValidUUID(uuid) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * 이메일 형식 검증
 * @param {string} email - 검증할 이메일
 * @returns {boolean} 유효성 여부
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * 전화번호 형식 검증 (한국 기준)
 * @param {string} phone - 검증할 전화번호
 * @returns {boolean} 유효성 여부
 */
export function isValidKoreanPhone(phone) {
  const phoneRegex = /^01[0-9]-?[0-9]{4}-?[0-9]{4}$/;
  return phoneRegex.test(phone?.replace(/\s/g, ""));
}

/**
 * 현재 타임스탬프를 다양한 형식으로 반환
 * @param {string} format - 형식 ('iso', 'unix', 'korean')
 * @returns {string|number} 포맷된 타임스탬프
 */
export function getCurrentTimestamp(format = "iso") {
  const now = new Date();

  switch (format) {
    case "unix":
      return Math.floor(now.getTime() / 1000);
    case "korean":
      return now.toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    case "iso":
    default:
      return now.toISOString();
  }
}
