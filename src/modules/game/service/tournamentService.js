/**
 * Tournament Service - 토너먼트 관련 서비스
 */
import { RoomNotFoundError } from "#shared/errors/index.js";

// 룸별 셔플된 매칭 정보를 임시 저장 (메모리 캐시)
const shuffleCache = new Map();

// 캐시 설정
const CACHE_CONFIG = {
  MAX_SIZE: 1000, // 최대 캐시 항목 수
  TTL_MS: 30 * 60 * 1000, // 30분 TTL
  CLEANUP_INTERVAL_MS: 5 * 60 * 1000, // 5분마다 정리
};

/**
 * 만료된 캐시 항목 정리
 */
const cleanupExpiredCache = () => {
  const now = Date.now();
  for (const [roomId, cached] of shuffleCache.entries()) {
    if (now - cached.createdAt.getTime() > CACHE_CONFIG.TTL_MS) {
      shuffleCache.delete(roomId);
    }
  }
};

// 주기적으로 만료된 캐시 정리
const cleanupInterval = setInterval(cleanupExpiredCache, CACHE_CONFIG.CLEANUP_INTERVAL_MS);

// 프로세스 종료 시 인터벌 정리
if (typeof process !== "undefined") {
  process.on("exit", () => clearInterval(cleanupInterval));
}

/**
 * 캐시 크기 제한 적용 (LRU 방식으로 가장 오래된 항목 제거)
 */
const enforceCacheSizeLimit = () => {
  if (shuffleCache.size >= CACHE_CONFIG.MAX_SIZE) {
    // 가장 오래된 항목 찾아서 제거
    let oldestRoomId = null;
    let oldestTime = Infinity;

    for (const [roomId, cached] of shuffleCache.entries()) {
      if (cached.createdAt.getTime() < oldestTime) {
        oldestTime = cached.createdAt.getTime();
        oldestRoomId = roomId;
      }
    }

    if (oldestRoomId !== null) {
      shuffleCache.delete(oldestRoomId);
    }
  }
};

/**
 * 게임 시작 가능 여부 확인
 */
export const checkGameStartReady = async (roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 룸과 플레이어 정보 조회
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              username: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  if (room.isClosed) {
    throw new Error("Tournament has already started or room is closed");
  }

  const totalPlayers = room.players.length;
  const readyPlayers = room.players.filter(player => player.isReady).length;
  const notReadyPlayers = room.players.filter(player => !player.isReady);

  // 게임 시작 조건: 최소 2명 이상, 모든 플레이어가 준비 완료
  const canStart = totalPlayers >= 2 && readyPlayers === totalPlayers;

  return {
    success: true,
    data: {
      canStart,
      totalPlayers,
      readyPlayers,
      players: room.players,
      notReadyPlayers: notReadyPlayers.map(p => ({
        userId: p.user.id,
        nickname: p.user.nickname,
        username: p.user.username,
      })),
      reasons: canStart ? [] : getCannotStartReasons(totalPlayers, readyPlayers, notReadyPlayers),
    },
  };
};

/**
 * 게임 시작 불가능한 이유들을 반환
 */
function getCannotStartReasons(totalPlayers, readyPlayers, notReadyPlayers) {
  const reasons = [];

  if (totalPlayers < 2) {
    reasons.push(`Need at least 2 players (currently ${totalPlayers})`);
  }

  if (readyPlayers < totalPlayers) {
    const notReadyCount = totalPlayers - readyPlayers;
    reasons.push(`${notReadyCount} player(s) not ready: ${notReadyPlayers.map(p => p.user.nickname).join(", ")}`);
  }

  return reasons;
}

/**
 * 매칭 셔플 (미리보기 생성)
 * 호스트만 호출 가능, 여러 번 호출하여 다시 셔플 가능
 */
export const shuffleMatches = async (userId, roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 룸과 플레이어 정보 조회
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              username: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  // 호스트 권한 확인
  if (room.hostId !== userId) {
    throw new Error("Only the host can shuffle matches");
  }

  if (room.isClosed) {
    throw new Error("Tournament has already started");
  }

  // 최소 플레이어 수 확인
  if (room.players.length < 2) {
    throw new Error("Need at least 2 players to create matches");
  }

  // 토너먼트 데이터 생성 (셔플)
  const tournamentData = createTournamentData(room.players);

  // 캐시 크기 제한 적용 (새 항목 추가 전에 확인)
  enforceCacheSizeLimit();

  // 캐시에 저장 (토너먼트 시작 시 사용)
  shuffleCache.set(roomId, {
    data: tournamentData,
    createdAt: new Date(),
    playerCount: room.players.length,
    playerIds: room.players
      .map(p => p.userId)
      .sort()
      .join(","),
  });

  return {
    success: true,
    data: {
      roomId,
      tournament: tournamentData,
      message: "Matches shuffled. Call start tournament API to begin the game.",
      canReshuffle: true,
    },
  };
};

/**
 * 셔플 캐시 삭제 (룸 삭제 시 호출)
 */
export const clearShuffleCache = roomId => {
  shuffleCache.delete(roomId);
};

/**
 * 토너먼트 시작 (기존 셔플 결과 사용)
 */
export const startTournament = async (userId, roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 룸과 플레이어 정보 조회
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              username: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  // 호스트 권한 확인
  if (room.hostId !== userId) {
    throw new Error("Only the host can start the tournament");
  }

  if (room.isClosed) {
    throw new Error("Tournament has already started");
  }

  // 게임 시작 조건 확인
  const readyCheck = await checkGameStartReady(roomId, prismaClient);
  if (!readyCheck.data.canStart) {
    const reasons = readyCheck.data.reasons.join(", ");
    throw new Error(`Cannot start tournament: ${reasons}`);
  }

  // 캐시된 셔플 데이터 확인
  const cached = shuffleCache.get(roomId);
  let tournamentData;

  if (cached) {
    // TTL 검증
    const isCacheExpired = Date.now() - cached.createdAt.getTime() > CACHE_CONFIG.TTL_MS;

    // 플레이어 구성이 변경되었는지 확인
    const currentPlayerIds = room.players
      .map(p => p.userId)
      .sort()
      .join(",");

    if (!isCacheExpired && cached.playerIds === currentPlayerIds) {
      // 캐시된 데이터 사용
      tournamentData = cached.data;
    } else {
      // 캐시 만료 또는 플레이어 변경됨 - 새로 셔플
      tournamentData = createTournamentData(room.players);
    }
  } else {
    // 셔플 안 함 - 새로 셔플
    tournamentData = createTournamentData(room.players);
  }

  // 룸 상태를 게임 진행중으로 변경
  const updatedRoom = await prisma.gameRoom.update({
    where: { id: roomId },
    data: {
      isClosed: true, // 게임 시작 후 새로운 플레이어 참가 불가
      status: "IN_PROGRESS",
      updatedAt: new Date(),
    },
    include: {
      host: {
        select: {
          nickname: true,
          username: true,
        },
      },
      players: {
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              username: true,
            },
          },
        },
      },
    },
  });

  // 캐시 삭제
  shuffleCache.delete(roomId);

  // TODO: 향후 토너먼트 브라켓을 데이터베이스에 저장할 수 있음
  // await saveTournamentBracket(roomId, tournamentData.matches, prisma);

  return {
    success: true,
    data: {
      room: updatedRoom,
      tournament: {
        ...tournamentData,
        roomId,
        startedAt: new Date().toISOString(),
        status: "started",
      },
    },
  };
};

/**
 * 토너먼트 데이터 생성 (셔플 및 매칭)
 */
function createTournamentData(players) {
  // 플레이어 셔플
  const shuffledPlayers = shuffleArray([...players]);

  // 토너먼트 브라켓 생성 (단순한 1vs1 매칭)
  const matches = createTournamentMatches(shuffledPlayers);

  return {
    shuffledPlayers: shuffledPlayers.map(p => ({
      userId: p.user.id,
      nickname: p.user.nickname,
      username: p.user.username,
      joinedAt: p.joinedAt,
    })),
    matches,
    totalRounds: Math.ceil(Math.log2(shuffledPlayers.length)),
    playersCount: shuffledPlayers.length,
  };
}

/**
 * Fisher-Yates 셔플 알고리즘
 */
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 토너먼트 매치 생성 (단순한 1vs1 페어링)
 */
function createTournamentMatches(players) {
  const matches = [];
  let matchIdCounter = 1;

  // 입력 배열을 복사하여 원본을 보존
  const playersCopy = [...players];

  // 플레이어가 홀수면 한 명은 부전승
  if (playersCopy.length % 2 !== 0) {
    const byePlayer = playersCopy.pop();
    matches.push({
      matchId: matchIdCounter++,
      round: 1,
      player1: {
        userId: byePlayer.user.id,
        nickname: byePlayer.user.nickname,
        username: byePlayer.user.username,
      },
      player2: null, // 부전승
      status: "bye",
      winner: byePlayer.user.id, // 부전승자는 자동 승리
      createdAt: new Date().toISOString(),
    });
  }

  // 나머지 플레이어들을 페어로 매칭
  for (let i = 0; i < playersCopy.length; i += 2) {
    if (i + 1 < playersCopy.length) {
      matches.push({
        matchId: matchIdCounter++,
        round: 1,
        player1: {
          userId: playersCopy[i].user.id,
          nickname: playersCopy[i].user.nickname,
          username: playersCopy[i].user.username,
        },
        player2: {
          userId: playersCopy[i + 1].user.id,
          nickname: playersCopy[i + 1].user.nickname,
          username: playersCopy[i + 1].user.username,
        },
        status: "pending",
        winner: null,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return matches;
}

/**
 * 토너먼트 브라켓을 데이터베이스에 저장 (향후 구현)
 */
async function saveTournamentBracket(roomId, matches, prisma) {
  // TODO: Tournament 및 Match 테이블이 있다면 여기서 저장
  // const tournament = await prisma.tournament.create({
  //   data: {
  //     roomId,
  //     status: 'started',
  //     startedAt: new Date(),
  //   },
  // });
  // for (const match of matches) {
  //   await prisma.match.create({
  //     data: {
  //       tournamentId: tournament.id,
  //       ...match,
  //     },
  //   });
  // }
}
