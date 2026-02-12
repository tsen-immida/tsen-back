// 게임 모듈 요청 스키마 정의

// 게임 룸 생성 요청 스키마
export const createGameRoomRequestSchema = {
  body: {
    type: "object",
    required: ["roomName", "maxUser", "isPublic"],
    properties: {
      roomName: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        description: "Room display name",
      },
      maxUser: {
        type: "integer",
        minimum: 2,
        maximum: 8,
        description: "Maximum number of users in the room",
      },
      isPublic: {
        type: "boolean",
        description: "Whether the room is public or private",
      },
      password: {
        type: "string",
        minLength: 4,
        maxLength: 20,
        description: "Room password (required for private rooms)",
      },
    },
    if: {
      properties: { isPublic: { const: false } },
    },
    then: {
      required: ["password"],
    },
  },
};

// 게임 룸 목록 조회 쿼리 스키마
export const gameRoomListRequestSchema = {
  querystring: {
    type: "object",
    properties: {
      isPublic: {
        type: "boolean",
        default: true,
        description: "Filter by public/private rooms",
      },
    },
  },
};

// 게임 룸 상세 조회 파라미터 스키마
export const gameRoomDetailRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID",
      },
    },
  },
};

// 게임 룸 참가 요청 스키마
export const joinGameRoomRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID to join",
      },
    },
  },
  body: {
    type: "object",
    properties: {
      password: {
        type: "string",
        description: "Room password (required for private rooms)",
      },
    },
  },
};

// 게임 룸 나가기 파라미터 스키마
export const leaveGameRoomRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID to leave",
      },
    },
  },
};

// 게임 룸 준비 상태 토글 파라미터 스키마
export const toggleReadyRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID",
      },
    },
  },
};

// 게임 시작 가능 여부 확인 파라미터 스키마
export const checkGameStartRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID to check start readiness",
      },
    },
  },
};

// 매칭 셔플 파라미터 스키마
export const shuffleMatchesRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID to shuffle matches",
      },
    },
  },
};

// 토너먼트 시작 파라미터 스키마
export const startTournamentRequestSchema = {
  params: {
    type: "object",
    required: ["roomId"],
    properties: {
      roomId: {
        type: "integer",
        minimum: 1,
        description: "Game room ID to start tournament",
      },
    },
  },
};
