import {
  commonErrorResponses,
  createSuccessResponseSchema,
} from "#shared/dto/error.dto.js";

export const recvfriendSchema = {
  description: "받은 친구 요청",
  tags: ["Friend"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "받은 친구 요청 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              requesterId: { type: "integer" },
              status: {
                type: "string",
                enum: ["PENDING", "ACCEPTED", "DECLINED", "BLOCKED"],
              },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              requester: {
                type: "object",
                properties: {
                  username: { type: "string" },
                  nickname: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    400: commonErrorResponses[400],
  },
};

export const sendFriendSchema = {
  description: "보낸 친구 요청",
  tags: ["Friend"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "보낸 친구 요청 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              receiverId: { type: "integer" },
              status: {
                type: "string",
                enum: ["PENDING", "ACCEPTED", "DECLINED", "BLOCKED"],
              },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              receiver: {
                type: "object",
                properties: {
                  username: { type: "string" },
                  nickname: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    400: commonErrorResponses[400],
  },
};

export const updateFriendStatusSchema = {
  description: "친구 상태 변경",
  tags: ["Friend"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["friendName", "status"],
    properties: {
      friendName: { type: "string" },
      status: {
        type: "string",
        enum: ["PENDING", "ACCEPTED", "DECLINED", "BLOCKED"],
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "친구 상태 변경 성공", {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: "object" },
      },
    }),
    400: commonErrorResponses[400],
  },
};

export const requestFriendSchema = {
  description: "친구 요청",
  tags: ["Friend"],
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    required: ["receiverName"],
    properties: {
      receiverName: {
        type: "string",
      },
    },
  },
  response: {
    200: createSuccessResponseSchema(200, "친구 요청 성공", {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: "object" },
      },
    }),
    400: commonErrorResponses[400],
  },
};

export const acceptedFriendListSchema = {
  description: "친구 목록",
  tags: ["Friend"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: "친구 목록 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            recv: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  requesterId: { type: "integer" },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" },
                  requester: {
                    type: "object",
                    properties: {
                      username: { type: "string" },
                      nickname: { type: "string" },
                    },
                  },
                },
              },
            },
            send: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  receiverId: { type: "integer" },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" },
                  receiver: {
                    type: "object",
                    properties: {
                      username: { type: "string" },
                      nickname: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    400: commonErrorResponses[400],
  },
};
