/**
 * Room Service - 게임 룸 CRUD 관련 서비스
 */
import bcrypt from "bcryptjs";
import { RoomNotFoundError } from "#shared/errors/index.js";

/**
 * 게임 룸 생성
 */
export const createGameRoom = async (userId, data, prismaClient) => {
  const { roomName, maxUser, isPublic, password } = data;

  const prisma = prismaClient;

  const activePlayer = await prisma.player.findFirst({
    where: {
      userId,
      room: {
        is: {
          status: {
            in: ["WAITING", "IN_PROGRESS"],
          },
        },
      },
    },
  });

  if (activePlayer) {
    const error = new Error("ALREADY_IN_ROOM"); // 이미 참여 중인 방이 있음
    error.statusCode = 400;
    error.data = activePlayer.roomId;
    throw error;
  }

  // 입력 데이터 검증
  if (maxUser < 2 || maxUser > 8) {
    throw new Error("Room capacity must be between 2 and 8 players");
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
      roomName,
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
      isReady: true, // 호스트의 준비 상태는 불필요함. 02-11 논의 내용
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
  const prisma = prismaClient;

  // 1. 쿼리 파라미터 타입 및 기본값 정규화
  const isPublicQuery = query.isPublic; // "true", "false", 혹은 undefined

  try {
    const rooms = await prisma.gameRoom.findMany({
      where: {
        isClosed: false,
        ...(isPublicQuery !== undefined && {
          isPublic: isPublicQuery === "true" || isPublicQuery === true,
        }),
      },
      include: {
        host: { select: { nickname: true, username: true } },
        _count: { select: { players: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    if (!rooms || rooms.length === 0) {
      return {
        success: true,
        data: { rooms: [] },
        message: "현재 참여 가능한 방이 존재하지 않습니다.",
      };
    }

    const roomsWithPlayerCount = rooms.map(room => ({
      ...room,
      playerCount: room._count?.players || 0,
      _count: undefined,
      password: undefined,
    }));

    return {
      success: true,
      data: { rooms: roomsWithPlayerCount },
    };
  } catch (err) {
    console.error("Get Room List Error Detail:", err);

    return {
      success: false, // 에러 상황임을 명시 (UX에 따라 true로 유지해도 무관)
      data: { rooms: [] },
      message: "방 목록을 불러오는 중 문제가 발생했습니다.",
      debug: err.message, // 개발 단계 확인용
    };
  }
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
