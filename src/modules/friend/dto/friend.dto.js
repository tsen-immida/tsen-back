import { commonErrorResponses } from "../../../shared/dto/error.dto.js";

export const recvfriendSchema = {
  description: "받은 친구 요청",
  tags: ["Friend"],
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
              status: { type: "string" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              requester: {
                type: "object",
                properties: {
                  id: { type: "integer" },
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

  400: commonErrorResponses[400],
};

export const updateFriendStatusSchema = {
  description: "친구 상태 변경",
  tags: ["Friend"],
  body: {
    type: "object",
    required: ["FriendId", "status"],
    properties: {
      FriendId: { type: "integer" },
      status: { type: "string" },
    },
  },
  response: {
    200: {
      discription: "친구 상태 변경 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: "object" },
      },
    },
  },
};
