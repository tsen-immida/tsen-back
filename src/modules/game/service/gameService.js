import bcrypt from "bcryptjs";
import {
  RoomNotFoundError,
  RoomIsFullError,
  RoomIsClosedError,
  WrongPasswordError,
  UserAlreadyInRoomError,
  AlreadyInAnotherRoomError,
  PlayerNotInRoomError,
  NotRoomHostError,
  CannotLeaveAsHostError,
  HostCannotReadyError,
  GameInProgressError,
  MaxRoomsExceededError,
} from "../../../shared/errors/index.js";

/**
 * 게임 룸 생성
 */
export const createGameRoom = async (userId, data, prismaClient) => {
  const { maxUser, isPublic, password } = data;
  const prisma = prismaClient;

  // 비공개 룸인 경우 패스워드 암호화
  let hashedPassword = null;
  if (!isPublic && password) {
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

  const skip = (page - 1) * limit;

  // 총 개수 조회
  const total = await prisma.gameRoom.count({
    where: {
      isPublic,
      isClosed: false,
    },
  });

  // 룸 목록 조회
  const rooms = await prisma.gameRoom.findMany({
    where: {
      isPublic,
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
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: limit,
  });

  // 플레이어 수 정보 추가
  const roomsWithPlayerCount = rooms.map(room => ({
    ...room,
    playerCount: room._count.players,
    _count: undefined,
  }));

  const totalPages = Math.ceil(total / limit);

  return {
    success: true,
    data: {
      rooms: roomsWithPlayerCount,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    },
  };
};

/**
 * 게임 룸 상세 조회
 */
export const getGameRoomDetail = async (roomId, prismaClient) => {
  const prisma = prismaClient;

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
      },
    },
  };
};

/**
 * 게임 룸 참가
 */
export const joinGameRoom = async (userId, roomId, data, prismaClient) => {
  const { password } = data || {};
  const prisma = prismaClient;

  // 룸 존재 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: true,
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  if (room.isClosed) {
    throw new RoomIsClosedError();
  }

  // 이미 참가한 사용자인지 확인
  const existingPlayer = room.players.find(player => player.userId === userId);
  if (existingPlayer) {
    throw new UserAlreadyInRoomError();
  }

  // 룸이 가득 찬지 확인
  if (room.players.length >= room.maxUser) {
    throw new RoomIsFullError();
  }

  // 비공개 룸인 경우 패스워드 확인
  if (!room.isPublic && room.password) {
    if (!password) {
      throw new WrongPasswordError();
    }

    const isValidPassword = await bcrypt.compare(password, room.password);
    if (!isValidPassword) {
      throw new WrongPasswordError();
    }
  }

  // 플레이어 추가
  await prisma.player.create({
    data: {
      userId,
      roomId,
      isReady: false,
    },
  });

  return {
    success: true,
    message: "Successfully joined the room",
  };
};

/**
 * 게임 룸 나가기
 */
export const leaveGameRoom = async (userId, roomId, prismaClient) => {
  const prisma = prismaClient;

  // 룸 존재 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: true,
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  // 플레이어가 룸에 있는지 확인
  const player = room.players.find(p => p.userId === userId);
  if (!player) {
    throw new PlayerNotInRoomError(userId, roomId);
  }

  // 호스트가 나가려는 경우
  if (room.hostId === userId) {
    // 다른 플레이어가 있으면 호스트 권한 이양
    const otherPlayers = room.players.filter(p => p.userId !== userId);

    if (otherPlayers.length > 0) {
      // 가장 먼저 들어온 플레이어에게 호스트 권한 이양
      const newHost = otherPlayers.sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt))[0];

      await prisma.$transaction([
        // 호스트 변경
        prisma.gameRoom.update({
          where: { id: roomId },
          data: { hostId: newHost.userId },
        }),
        // 기존 호스트 제거
        prisma.player.delete({
          where: {
            userId_roomId: {
              userId,
              roomId,
            },
          },
        }),
      ]);
    } else {
      // 호스트 혼자 있으면 룸과 관련된 모든 데이터 삭제
      await prisma.$transaction(async tx => {
        // 1. 플레이어 삭제
        await tx.player.deleteMany({
          where: { roomId },
        });

        // 2. 라운드 삭제
        await tx.round.deleteMany({
          where: { roomId },
        });

        // 3. 게임 히스토리 삭제
        await tx.gameHistory.deleteMany({
          where: { roomId },
        });

        // 4. 룸 삭제
        await tx.gameRoom.delete({
          where: { id: roomId },
        });
      });
    }
  } else {
    // 일반 플레이어는 그냥 제거
    await prisma.player.delete({
      where: {
        userId_roomId: {
          userId,
          roomId,
        },
      },
    });
  }

  return {
    success: true,
    message: "Successfully left the room",
  };
};

/**
 * 준비 상태 토글
 */
export const toggleReady = async (userId, roomId, prismaClient) => {
  const prisma = prismaClient;

  // 룸 존재 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  // 플레이어 조회
  const player = await prisma.player.findUnique({
    where: {
      userId_roomId: {
        userId,
        roomId,
      },
    },
  });

  if (!player) {
    throw new PlayerNotInRoomError(userId, roomId);
  }

  // 준비 상태 토글
  const updatedPlayer = await prisma.player.update({
    where: {
      userId_roomId: {
        userId,
        roomId,
      },
    },
    data: {
      isReady: !player.isReady,
    },
  });

  return {
    success: true,
    data: {
      isReady: updatedPlayer.isReady,
    },
  };
};
