// 공통 에러 응답 스키마
export const errorResponseSchema = {
  type: "object",
  properties: {
    success: {
      type: "boolean",
      example: false,
      description: "요청 성공 여부",
    },
    error: {
      type: "string",
      description: "에러 메시지",
    },
    code: {
      type: "string",
      description: "에러 코드",
    },
    statusCode: {
      type: "integer",
      description: "HTTP 상태 코드",
    },
    timestamp: {
      type: "string",
      format: "date-time",
      description: "에러 발생 시간",
    },
  },
};

// 공통 성공 응답 스키마의 기본 필드
export const baseSuccessResponseProperties = {
  success: {
    type: "boolean",
    example: true,
    description: "요청 성공 여부",
  },
  statusCode: {
    type: "integer",
    description: "HTTP 상태 코드",
  },
  message: {
    type: "string",
    description: "응답 메시지",
    example: "Success",
  },
  timestamp: {
    type: "string",
    format: "date-time",
    description: "응답 시간",
  },
};

/**
 * 성공 응답 스키마 생성 헬퍼
 * @param {number} statusCode - HTTP 상태 코드
 * @param {string} description - 응답 설명
 * @param {object} dataSchema - data 필드의 스키마
 * @returns {object} 성공 응답 스키마
 */
export const createSuccessResponseSchema = (statusCode, description, dataSchema) => ({
  description,
  type: "object",
  properties: {
    ...baseSuccessResponseProperties,
    statusCode: {
      type: "integer",
      example: statusCode,
    },
    data: dataSchema,
  },
});

// 상태 코드별 에러 응답 스키마
export const createErrorResponse = (statusCode, description, errorCode, errorMessage) => ({
  description,
  ...errorResponseSchema,
  properties: {
    ...errorResponseSchema.properties,
    statusCode: {
      type: "integer",
      example: statusCode,
    },
    code: {
      type: "string",
      example: errorCode,
    },
    error: {
      type: "string",
      example: errorMessage,
    },
  },
});

// 자주 사용되는 에러 응답들
export const commonErrorResponses = {
  400: createErrorResponse(400, "잘못된 요청", "BAD_REQUEST", "Bad Request"),
  401: createErrorResponse(401, "인증되지 않음", "UNAUTHORIZED", "Unauthorized"),
  403: createErrorResponse(403, "권한 없음", "FORBIDDEN", "Forbidden"),
  404: createErrorResponse(404, "리소스를 찾을 수 없음", "NOT_FOUND", "Not Found"),
  409: createErrorResponse(409, "데이터 충돌", "CONFLICT", "Data already exists"),
  500: createErrorResponse(500, "서버 내부 오류", "INTERNAL_ERROR", "Internal server error"),
};

// 유효성 검사 에러 (details 필드 포함)
export const validationErrorResponse = {
  description: "유효성 검사 실패",
  type: "object",
  properties: {
    ...errorResponseSchema.properties,
    statusCode: {
      type: "integer",
      example: 400,
    },
    code: {
      type: "string",
      example: "VALIDATION_ERROR",
    },
    error: {
      type: "string",
      example: "Validation failed",
    },
    details: {
      type: "array",
      description: "유효성 검사 실패 세부 정보",
      items: {
        type: "object",
        properties: {
          instancePath: { type: "string" },
          schemaPath: { type: "string" },
          keyword: { type: "string" },
          params: { type: "object" },
          message: { type: "string" },
        },
      },
    },
  },
};
