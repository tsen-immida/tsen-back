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
import { clearShuffleCache } from "./tournamentService.js";

/**
 * 게임 룸 참가
 */
export const joinGameRoom = async (userId, roomId, data, prismaClient) => {
  const { password } = data || {};
  const prisma = prismaClient;

  // userId가 실제 존재하는지 확인
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new Error("User not found: Cannot join game room");
  }

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  const existingPlayer = await prisma.player.findFirst({
    where: { userId },
    include: {
      room: true,
    },
  });

  if (existingPlayer) {
    if (existingPlayer.roomId === roomId) {
      return {
        success: true,
        message: "Already in this room, proceeding to waiting room",
        isAlreadyMember: true, // 프론트엔드 참고용 플래그
      };
    }

    if (!existingPlayer.room.isClosed) {
      throw new Error(`You are already in room ${existingPlayer.roomId}. Please leave that room first.`);
    }
  }

  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      _count: { select: { players: true } }, // 플레이어 수를 효율적으로 가져옴
    },
  });

  if (!room) throw new RoomNotFoundError();
  if (room.isClosed) throw new RoomIsClosedError();

  if (room._count.players >= room.maxUser) {
    throw new RoomIsFullError();
  }

  if (!room.isPublic && room.password) {
    if (!password) throw new WrongPasswordError();
    const isValidPassword = await bcrypt.compare(password, room.password);
    if (!isValidPassword) throw new WrongPasswordError();
  }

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
      data: {
        newHostId: newHost.userId,
      },
    };
  } else {
    // 호스트 혼자 있으면 룸과 관련된 모든 데이터 삭제
    await deleteRoomCompletely(roomId, prisma);

    return {
      success: true,
      message: "Successfully left the room and the room has been deleted",
      data: {
        roomDeleted: true,
      },
    };
  }
}

/**
 * 룸과 관련된 모든 데이터를 완전히 삭제
 */
async function deleteRoomCompletely(roomId, prisma) {
  // 셔플 캐시 정리
  clearShuffleCache(roomId);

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
 * 게임 결과 저장 + 방 종료 (프론트에서 gameOver 수신 후 호출)
 */
export const saveMatchResult = async (userId, roomId, data, prismaClient) => {
  const { winnerNum, p1Score, p2Score } = data;
  const prisma = prismaClient;

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room ID");
  }

  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: { players: { orderBy: { joinedAt: "asc" } } },
  });

  if (!room) throw new RoomNotFoundError();

  const isPlayer = room.players.some(p => p.userId === userId);
  if (!isPlayer) throw new Error("Not a player in this room");

  // 이미 저장된 경우 idempotent 처리
  if (room.status === "FINISHED") {
    return { success: true, data: { message: "Already saved" } };
  }

  const p1UserId = room.players[0]?.userId;
  const p2UserId = room.players[1]?.userId;
  if (!p1UserId || !p2UserId) throw new Error("Not enough players");

  const winnerId = winnerNum === 1 ? p1UserId : p2UserId;
  const loserId = winnerNum === 1 ? p2UserId : p1UserId;
  const now = new Date();

  await prisma.$transaction([
    prisma.round.create({
      data: {
        roomId,
        player1Id: p1UserId,
        player2Id: p2UserId,
        player1Score: p1Score,
        player2Score: p2Score,
        status: "FINISHED",
        depth: 0,
        startedAt: now,
        finishedAt: now,
      },
    }),
    prisma.userStats.upsert({
      where: { userId: winnerId },
      update: {
        totalGames: { increment: 1 },
        [winnerNum === 1 ? "leftWins" : "rightWins"]: { increment: 1 },
      },
      create: {
        userId: winnerId,
        totalGames: 1,
        [winnerNum === 1 ? "leftWins" : "rightWins"]: 1,
      },
    }),
    prisma.userStats.upsert({
      where: { userId: loserId },
      update: {
        totalGames: { increment: 1 },
        [winnerNum === 1 ? "rightLosses" : "leftLosses"]: { increment: 1 },
      },
      create: {
        userId: loserId,
        totalGames: 1,
        [winnerNum === 1 ? "rightLosses" : "leftLosses"]: 1,
      },
    }),
    prisma.gameHistory.upsert({
      where: { roomId },
      update: { winnerId, status: "FINISHED", finishedAt: now },
      create: { roomId, winnerId, status: "FINISHED", startedAt: now, finishedAt: now, totalRounds: 1 },
    }),
    prisma.gameRoom.update({
      where: { id: roomId },
      data: { isClosed: true, status: "FINISHED" },
    }),
  ]);

  return { success: true, data: { message: "Game result saved" } };
};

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
