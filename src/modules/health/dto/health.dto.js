/**
 * 헬스 체크 DTO (스키마 정의)
 */
import { createSuccessResponseSchema, baseSuccessResponseProperties } from "#shared/dto/error.dto.js";

// 데이터베이스 헬스 스키마
const databaseHealthSchema = {
  type: "object",
  properties: {
    status: { type: "string" },
    timestamp: { type: "string", format: "date-time" },
    message: { type: "string" },
    responseTime: { type: "number" },
  },
};

// 헬스 응답 스키마
export const healthResponseSchema = {
  description: "Health check successful",
  type: "object",
  properties: {
    ...baseSuccessResponseProperties,
    data: {
      type: "object",
      properties: {
        status: { type: "string" },
        timestamp: { type: "string", format: "date-time" },
        uptime: { type: "number" },
        database: databaseHealthSchema,
        environment: { type: "string" },
      },
    },
  },
};

export const healthSchema = {
  description: "Health check endpoint",
  tags: ["Health"],
  response: {
    200: healthResponseSchema,
  },
};

export const detailedHealthSchema = {
  description: "Detailed health check endpoint",
  tags: ["Health"],
  response: {
    200: {
      description: "Detailed health check successful",
      type: "object",
      properties: {
        ...baseSuccessResponseProperties,
        data: {
          type: "object",
          properties: {
            status: { type: "string" },
            timestamp: { type: "string", format: "date-time" },
            uptime: { type: "number" },
            database: databaseHealthSchema,
            environment: { type: "string" },
            version: { type: "string" },
            api: {
              type: "object",
              properties: {
                name: { type: "string" },
                documentation: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
};

export const rootSchema = {
  description: "API root endpoint",
  tags: ["Health"],
  response: {
    200: createSuccessResponseSchema(200, "API information", {
      type: "object",
      properties: {
        message: { type: "string" },
        version: { type: "string" },
        endpoints: {
          type: "object",
          properties: {
            health: { type: "string" },
            detailedHealth: { type: "string" },
          },
        },
      },
    }),
  },
};
