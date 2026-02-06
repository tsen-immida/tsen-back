/**
 * Room Service - 게임 룸 CRUD 관련 서비스
 */
import bcrypt from "bcryptjs";
import {
  RoomNotFoundError,
  RoomIsFullError,
  RoomIsClosedError,
  WrongPasswordError,
  UserAlreadyInRoomError,
  PlayerNotInRoomError,
} from "../../../shared/errors/index.js";

/**
 * 게임 룸 생성
 */
export const createGameRoom = async (userId, data, prismaClient) => {
  const { maxUser, isPublic, password } = data;
  const prisma = prismaClient;

  // 입력 데이터 검증
  if (maxUser < 2 || maxUser > 16) {
    throw new Error("Room capacity must be between 2 and 16 players");
  }

  // 비공개 룸인 경우 패스워드 검증 및 암호화
  let hashedPassword = null;
  if (!isPublic) {
    if (!password || password.length < 4) {
      throw new Error("Private rooms require a password with at least 4 characters");
    }
    hashedPassword = await bcrypt.hash(password, 12);
  }

  // 룸 생성
  const room = await prisma.gameRoom.create({
    data: {
      hostId: userId,
      maxUser,
      isPublic,
      password: hashedPassword,
    },
    include: {
      host: {
        select: {
          nickname: true,
          username: true,
        },
      },
    },
  });

  // 호스트를 플레이어로 추가
  await prisma.player.create({
    data: {
      userId,
      roomId: room.id,
      isReady: false, // 호스트는 기본적으로 준비 상태가 아님
    },
  });

  return {
    success: true,
    data: {
      room: {
        ...room,
        password: undefined, // 패스워드는 응답에서 제외
      },
    },
  };
};

/**
 * 게임 룸 목록 조회 (공개 룸만)
 */
export const getGameRoomList = async (query, prismaClient) => {
  const { page = 1, limit = 10, isPublic = true } = query;
  const prisma = prismaClient;

  // 페이지네이션 검증
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit))); // 최대 50개까지만 허용
  const skip = (pageNum - 1) * limitNum;

  // 총 개수 조회
  const total = await prisma.gameRoom.count({
    where: {
      isPublic: Boolean(isPublic),
      isClosed: false,
    },
  });

  // 룸 목록 조회
  const rooms = await prisma.gameRoom.findMany({
    where: {
      isPublic: Boolean(isPublic),
      isClosed: false,
    },
    include: {
      host: {
        select: {
          nickname: true,
          username: true,
        },
      },
      _count: {
        select: {
          players: true,
        },
      },
    },
    orderBy: [
      { createdAt: "desc" }, // 최신순
    ],
    skip,
    take: limitNum,
  });

  // 플레이어 수 정보 추가 및 데이터 정규화
  const roomsWithPlayerCount = rooms.map(room => ({
    ...room,
    playerCount: room._count.players,
    _count: undefined,
    password: undefined, // 패스워드 필드 제거
  }));

  const totalPages = Math.ceil(total / limitNum);

  return {
    success: true,
    data: {
      rooms: roomsWithPlayerCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
    },
  };
};

/**
 * 게임 룸 상세 조회
 */
export const getGameRoomDetail = async (roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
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

  return {
    success: true,
    data: {
      room: {
        ...room,
        playerCount: room.players.length,
        password: undefined, // 패스워드는 응답에서 제외
        isFull: room.players.length >= room.maxUser,
        canJoin: !room.isClosed && room.players.length < room.maxUser,
      },
    },
  };
};

/**
 * 사용자의 현재 게임 룸 조회
 */
export const getUserCurrentRoom = async (userId, prismaClient) => {
  const prisma = prismaClient;

  const player = await prisma.player.findFirst({
    where: { userId },
    include: {
      room: {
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
                  nickname: true,
                  username: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!player) {
    return {
      success: true,
      data: {
        room: null,
      },
    };
  }

  return {
    success: true,
    data: {
      room: {
        ...player.room,
        playerCount: player.room.players.length,
        password: undefined,
        userIsHost: player.room.hostId === userId,
      },
    },
  };
};
