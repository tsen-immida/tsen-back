/**
 * Player Service - 플레이어 관련 서비스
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
 * 게임 룸 참가
 */
export const joinGameRoom = async (userId, roomId, data, prismaClient) => {
  const { password } = data || {};
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 사용자가 이미 다른 룸에 있는지 확인
  const existingPlayerInAnyRoom = await prisma.player.findFirst({
    where: { userId },
    include: {
      room: {
        select: {
          id: true,
          isClosed: true,
        },
      },
    },
  });

  if (existingPlayerInAnyRoom && !existingPlayerInAnyRoom.room.isClosed) {
    throw new Error(`You are already in room ${existingPlayerInAnyRoom.roomId}. Please leave that room first.`);
  }

  // 룸 존재 및 상태 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        select: {
          userId: true,
        },
      },
    },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  if (room.isClosed) {
    throw new RoomIsClosedError();
  }

  // 이미 참가한 사용자인지 확인
  const isAlreadyInRoom = room.players.some(player => player.userId === userId);
  if (isAlreadyInRoom) {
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

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 룸 존재 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        select: {
          userId: true,
          joinedAt: true,
        },
      },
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
    return await handleHostLeave(userId, roomId, room, prisma);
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
 * 호스트가 룸을 나가는 경우 처리
 */
async function handleHostLeave(userId, roomId, room, prisma) {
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

    return {
      success: true,
      message: "Successfully left the room and transferred host privileges",
      newHostId: newHost.userId,
    };
  } else {
    // 호스트 혼자 있으면 룸과 관련된 모든 데이터 삭제
    await deleteRoomCompletely(roomId, prisma);

    return {
      success: true,
      message: "Successfully left the room and the room has been deleted",
      roomDeleted: true,
    };
  }
}

/**
 * 룸과 관련된 모든 데이터를 완전히 삭제
 */
async function deleteRoomCompletely(roomId, prisma) {
  await prisma.$transaction(async tx => {
    // 1. 플레이어 삭제
    await tx.player.deleteMany({
      where: { roomId },
    });

    // 2. 라운드 삭제 (있다면)
    await tx.round.deleteMany({
      where: { roomId },
    });

    // 3. 게임 히스토리 삭제 (있다면)
    await tx.gameHistory.deleteMany({
      where: { roomId },
    });

    // 4. 룸 삭제
    await tx.gameRoom.delete({
      where: { id: roomId },
    });
  });
}

/**
 * 준비 상태 토글
 */
export const toggleReady = async (userId, roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  // 룸 존재 확인
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new RoomNotFoundError();
  }

  if (room.isClosed) {
    throw new Error("Cannot change ready status in a closed room");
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
      userId,
      roomId,
    },
  };
};

/**
 * 룸의 모든 플레이어 정보 조회
 */
export const getRoomPlayers = async (roomId, prismaClient) => {
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  const players = await prisma.player.findMany({
    where: { roomId },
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
  });

  return {
    success: true,
    data: {
      players,
      totalPlayers: players.length,
      readyPlayers: players.filter(p => p.isReady).length,
    },
  };
};
