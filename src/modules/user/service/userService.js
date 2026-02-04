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

  // 사용자가 참여한 라운드(매치) 조회 - 1대1 매치 기준
  const [matchHistories, totalCount] = await Promise.all([
    prisma.round.findMany({
      where: {
        OR: [{ player1Id: user.id }, { player2Id: user.id }],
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
            gameHistory: true,
          },
        },
        player1: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                nickname: true,
              },
            },
          },
        },
        player2: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                nickname: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),
    prisma.round.count({
      where: {
        OR: [{ player1Id: user.id }, { player2Id: user.id }],
      },
    }),
  ]); // 응답 데이터 포맷팅 - 1대1 매치 기준
  const formattedHistories = matchHistories.map(match => {
    // 1대1 매치이므로 항상 2명의 플레이어
    const player1 = match.player1;
    const player2 = match.player2;

    // 현재 사용자가 player1인지 player2인지 확인
    const isCurrentUserPlayer1 = player1.userId === user.id;
    const currentUserScore = isCurrentUserPlayer1 ? match.player1Score : match.player2Score;
    const opponentScore = isCurrentUserPlayer1 ? match.player2Score : match.player1Score;

    // 상대방 정보
    const opponent = isCurrentUserPlayer1 ? player2 : player1;

    const players = [
      // 현재 사용자 (항상 left 팀으로 설정)
      {
        id: user.id,
        name: "Me",
        username: user.username,
        nickname: user.nickname,
        team: "left",
        score: currentUserScore || 0,
        joinedAt: isCurrentUserPlayer1 ? player1.joinedAt : player2.joinedAt,
        isCurrentUser: true,
      },
      // 상대방 (항상 right 팀으로 설정)
      {
        id: opponent.user.id,
        name: opponent.user.nickname || opponent.user.username,
        username: opponent.user.username,
        nickname: opponent.user.nickname,
        team: "right",
        score: opponentScore || 0,
        joinedAt: opponent.joinedAt,
        isCurrentUser: false,
      },
    ];

    // 매치 결과 판정
    const isWinner = (currentUserScore || 0) > (opponentScore || 0);

    return {
      id: match.id,
      roomId: match.roomId,
      matchId: match.id, // 라운드 ID가 매치 ID
      status: match.status,
      startedAt: match.startedAt,
      finishedAt: match.finishedAt,
      depth: match.depth, // 토너먼트 단계
      isWinner: isWinner,
      host: match.room.host,
      players: players, // 항상 2명의 플레이어 (Me + 상대방)
      // 게임 히스토리 정보를 직접 최상위에 포함
      gameId: match.room.gameHistory?.id,
      gameStatus: match.room.gameHistory?.status,
      gameStartedAt: match.room.gameHistory?.startedAt,
      gameFinishedAt: match.room.gameHistory?.finishedAt,
      gameDuration: match.room.gameHistory?.duration,
      totalRounds: match.room.gameHistory?.totalRounds,
      gameWinnerId: match.room.gameHistory?.winnerId,
      gameWinner: match.room.gameHistory?.winner,
      createdAt: match.createdAt,
    };
  });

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
