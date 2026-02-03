// 게임 히스토리 리스트 조회 요청 DTO
export const getGameHistoriesRequestSchema = {
  params: {
    type: "object",
    required: ["username"],
    properties: {
      username: {
        type: "string",
        minLength: 1,
        maxLength: 50,
        pattern: "^[a-zA-Z0-9_]+$",
        description: "사용자 아이디",
      },
    },
  },
  query: {
    type: "object",
    properties: {
      page: {
        type: "integer",
        minimum: 1,
        default: 1,
        description: "페이지 번호",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        default: 10,
        description: "페이지당 항목 수",
      },
    },
  },
};

// 사용자 통계 조회 요청 DTO
export const getUserStatsRequestSchema = {
  params: {
    type: "object",
    required: ["username"],
    properties: {
      username: {
        type: "string",
        minLength: 1,
        maxLength: 50,
        pattern: "^[a-zA-Z0-9_]+$",
        description: "사용자 아이디",
      },
    },
  },
};
