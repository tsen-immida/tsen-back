// 게임 히스토리 리스트 조회 요청 DTO
export const getGameHistoriesRequestSchema = {
  description: "사용자의 게임 히스토리 리스트 조회",
  tags: ["User"],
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
  response: {
    200: {
      description: "게임 히스토리 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            histories: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer", description: "라운드 ID" },
                  roomId: { type: "integer", description: "방 ID" },
                  matchId: { type: "integer", description: "매치 ID" },
                  status: { type: "string", enum: ["PENDING", "ONGOING", "FINISHED"], description: "매치 상태" },
                  startedAt: { type: "string", format: "date-time", nullable: true, description: "매치 시작 시간" },
                  finishedAt: { type: "string", format: "date-time", nullable: true, description: "매치 종료 시간" },
                  depth: { type: "integer", description: "토너먼트 단계 (0=결승, 1=준결승...)" },
                  isWinner: { type: "boolean", description: "현재 사용자가 승리했는지 여부" },
                  host: {
                    type: "object",
                    properties: {
                      id: { type: "integer" },
                      username: { type: "string" },
                      nickname: { type: "string" },
                    },
                  },
                  players: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "integer", description: "플레이어 ID" },
                        name: { type: "string", description: "표시될 이름 (현재 사용자는 'Me')" },
                        username: { type: "string" },
                        nickname: { type: "string" },
                        team: { type: "string", enum: ["left", "right"], description: "팀 (현재 사용자는 left)" },
                        score: { type: "integer", description: "매치 점수" },
                        joinedAt: { type: "string", format: "date-time" },
                        isCurrentUser: { type: "boolean" },
                      },
                    },
                  },
                  gameId: { type: "integer", nullable: true, description: "게임 ID" },
                  gameStatus: { type: "string", nullable: true, description: "게임 상태" },
                  gameStartedAt: { type: "string", format: "date-time", nullable: true, description: "게임 시작 시간" },
                  gameFinishedAt: {
                    type: "string",
                    format: "date-time",
                    nullable: true,
                    description: "게임 종료 시간",
                  },
                  gameDuration: { type: "integer", nullable: true, description: "게임 진행 시간 (초)" },
                  totalRounds: { type: "integer", nullable: true, description: "총 라운드 수" },
                  gameWinnerId: { type: "integer", nullable: true, description: "게임 우승자 ID" },
                  createdAt: { type: "string", format: "date-time", description: "생성 시간" },
                },
              },
            },
            pagination: {
              type: "object",
              properties: {
                page: { type: "integer" },
                limit: { type: "integer" },
                totalCount: { type: "integer" },
                totalPages: { type: "integer" },
                hasNext: { type: "boolean" },
                hasPrev: { type: "boolean" },
              },
            },
          },
        },
      },
    },
    400: {
      description: "잘못된 요청",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
        timestamp: { type: "string", format: "date-time" },
      },
    },
    404: {
      description: "사용자를 찾을 수 없음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
        timestamp: { type: "string", format: "date-time" },
      },
    },
  },
};

// 사용자 통계 조회 요청 DTO
export const getUserStatsRequestSchema = {
  description: "사용자 통계 조회",
  tags: ["User"],
  security: [{ bearerAuth: [] }],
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
  response: {
    200: {
      description: "사용자 통계 조회 성공",
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "object",
          properties: {
            user: {
              type: "object",
              properties: {
                id: { type: "integer" },
                username: { type: "string" },
                nickname: { type: "string" },
              },
            },
            stats: {
              type: "object",
              properties: {
                leftWins: { type: "integer", description: "매치(left) 승리 수" },
                leftLosses: { type: "integer", description: "매치(left) 패배 수" },
                rightWins: { type: "integer", description: "매치(right) 승리 수" },
                rightLosses: { type: "integer", description: "매치(right) 패배 수" },
                championships: { type: "integer", description: "토너먼트 우승 수" },
                totalGames: { type: "integer", description: "총 게임 수" },
                winRate: { type: "string", description: "승률 (백분율)" },
              },
            },
          },
        },
      },
    },
    401: {
      description: "인증되지 않음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
        timestamp: { type: "string", format: "date-time" },
      },
    },
    404: {
      description: "사용자를 찾을 수 없음",
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        code: { type: "string" },
        timestamp: { type: "string", format: "date-time" },
      },
    },
  },
};
