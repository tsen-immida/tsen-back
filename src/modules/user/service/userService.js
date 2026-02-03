import { UserNotFoundError } from "../../../shared/errors/index.js";

// 사용자의 게임 히스토리 리스트 조회
export const getGameHistories = async (username, options, prismaClient) => {
  const prisma = prismaClient;
  const { page, limit } = options;

  // 사용자 존재 여부 확인
  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw new UserNotFoundError(`User with username '${username}' not found`);
  }

  // 페이지네이션 계산
  const skip = (page - 1) * limit;

  // 게임 히스토리 조회 (해당 사용자가 참여한 게임들)
  const [gameHistories, totalCount] = await Promise.all([
    prisma.gameHistory.findMany({
      where: {
        room: {
          players: {
            some: {
              userId: user.id,
            },
          },
        },
      },
      include: {
        room: {
          include: {
            host: {
              select: {
                id: true,
                username: true,
                nickname: true,
              },
            },
          },
        },
        winner: {
          select: {
            id: true,
            username: true,
            nickname: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),
    prisma.gameHistory.count({
      where: {
        room: {
          players: {
            some: {
              userId: user.id,
            },
          },
        },
      },
    }),
  ]);

  // 응답 데이터 포맷팅
  const formattedHistories = gameHistories.map(history => ({
    id: history.id,
    roomId: history.roomId,
    status: history.status,
    startedAt: history.startedAt,
    finishedAt: history.finishedAt,
    duration: history.duration,
    totalRounds: history.totalRounds,
    isWinner: history.winnerId === user.id,
    winner: history.winner,
    host: history.room.host,
    createdAt: history.createdAt,
  }));

  return {
    success: true,
    data: {
      histories: formattedHistories,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page * limit < totalCount,
        hasPrev: page > 1,
      },
    },
  };
};

// 사용자 통계 조회
export const getUserStats = async (username, prismaClient) => {
  const prisma = prismaClient;

  // 사용자 존재 여부 확인
  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      userStats: true,
    },
  });

  if (!user) {
    throw new UserNotFoundError(`User with username '${username}' not found`);
  }

  // 통계가 없는 경우 기본값 반환
  const stats = user.userStats || {
    leftWins: 0,
    leftLosses: 0,
    rightWins: 0,
    rightLosses: 0,
    championships: 0,
    totalGames: 0,
  };

  return {
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
      },
      stats: {
        leftWins: stats.leftWins,
        leftLosses: stats.leftLosses,
        rightWins: stats.rightWins,
        rightLosses: stats.rightLosses,
        championships: stats.championships,
        totalGames: stats.totalGames,
        winRate: stats.totalGames > 0 ? (((stats.leftWins + stats.rightWins) / stats.totalGames) * 100).toFixed(2) : 0,
      },
    },
  };
};
