// 테스트 유틸리티 함수들
import fastify from "fastify";
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

// 테스트용 Fastify 애플리케이션 생성
export async function createTestApp() {
  const app = fastify({
    logger: false, // 테스트에서는 로깅 비활성화
  });

  // 테스트용 Prisma 클라이언트
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  // Prisma 플러그인 등록
  app.decorate("prisma", prisma);

  // CORS 플러그인 등록
  await app.register(import("@fastify/cors"), {
    origin: true,
  });

  // JWT 플러그인 등록
  await app.register(import("@fastify/jwt"), {
    secret: process.env.JWT_SECRET,
  });

  // 에러 핸들러 플러그인 등록
  await app.register(import("../src/shared/plugins/errorHandler.js"));

  // 라우트 등록
  await app.register(import("../src/routes/health.js"));
  await app.register(import("../src/routes/auth.js"), { prefix: "/api/v1/auth" });
  await app.register(import("./routes/testGameRoutes.js"), { prefix: "/api/v1/game" });

  return app;
}

// 테스트용 사용자 생성
export async function createTestUser(prisma, userData = {}) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const defaultUser = {
    email: `test-${timestamp}-${random}@example.com`,
    password: await bcrypt.hash("password123", 12),
    username: `testuser-${timestamp}-${random}`,
    nickname: `Test User ${random}`,
    ...userData,
  };

  return await prisma.user.create({
    data: defaultUser,
  });
}

// 테스트용 게임 룸 생성
export async function createTestGameRoom(prisma, hostId, roomData = {}) {
  // hostId가 실제로 존재하는지 확인하고, 없으면 새로 생성
  const hostUser = await ensureUserExists(prisma, hostId);
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const defaultRoom = {
    hostId: hostUser.id,
    roomName: roomData.roomName || `Test Room ${timestamp}-${random}`,
    maxUser: 4,
    isPublic: true,
    isClosed: false,
    ...roomData,
  };

  return await prisma.gameRoom.create({
    data: defaultRoom,
  });
}

// 테스트용 플레이어 생성
export async function createTestPlayer(prisma, userId, roomId, playerData = {}) {
  // userId와 roomId가 실제로 존재하는지 확인하고, 없으면 새로 생성
  const user = await ensureUserExists(prisma, userId);
  const room = await ensureRoomExists(prisma, roomId, user.id);

  const defaultPlayer = {
    userId: user.id,
    roomId: room.id,
    isReady: false,
    ...playerData,
  };

  return await prisma.player.create({
    data: defaultPlayer,
  });
}

// JWT 토큰 생성
export function generateTestToken(app, userId) {
  return app.jwt.sign({
    userId,
    id: userId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1시간 후 만료
  });
}

// 데이터베이스 정리
export async function cleanupDatabase(prisma) {
  // Prisma의 deleteMany를 사용한 안전한 정리
  try {
    // 외래 키 제약 조건을 고려한 순서로 삭제
    await prisma.round.deleteMany();
    await prisma.gameHistory.deleteMany();
    await prisma.friend.deleteMany();
    await prisma.player.deleteMany();
    await prisma.userStats.deleteMany();
    await prisma.gameRoom.deleteMany();
    await prisma.user.deleteMany();
  } catch (error) {
    console.warn("Database cleanup warning, trying alternative method:", error.message);

    // 강력한 정리 방법 (MySQL 전용) - 올바른 테이블명 사용
    try {
      await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;
      await prisma.$executeRaw`DELETE FROM rounds`;
      await prisma.$executeRaw`DELETE FROM game_histories`;
      await prisma.$executeRaw`DELETE FROM friends`;
      await prisma.$executeRaw`DELETE FROM players`;
      await prisma.$executeRaw`DELETE FROM user_stats`;
      await prisma.$executeRaw`DELETE FROM game_rooms`;
      await prisma.$executeRaw`DELETE FROM users`;
      await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;
      console.log("Database cleaned up using raw SQL");
    } catch (rawError) {
      console.warn("Raw SQL cleanup also failed:", rawError.message);
    }
  }
}

// 테스트용 인증된 요청 헤더 생성
export function createAuthHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

// 강력한 데이터베이스 정리 (모든 테스트 전에 실행)
export async function forceCleanupDatabase(prisma) {
  try {
    await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;

    // 실제 테이블 이름 사용 (snake_case)
    const tables = ["rounds", "game_histories", "friends", "players", "user_stats", "game_rooms", "users"];
    for (const table of tables) {
      await prisma.$executeRaw(Prisma.sql`DELETE FROM ${Prisma.raw(table)}`);
    }

    // AUTO_INCREMENT 카운터 리셋
    for (const table of tables) {
      try {
        await prisma.$executeRaw(Prisma.sql`ALTER TABLE ${Prisma.raw(table)} AUTO_INCREMENT = 1`);
      } catch (resetError) {
        // AUTO_INCREMENT가 없는 테이블은 무시
      }
    }

    await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;
    console.log("Database force cleanup completed");
  } catch (error) {
    console.error("Force cleanup failed:", error.message);
    // 강제 정리 실패는 치명적이지 않음 - 일반 정리로 fallback
  }
}

// 사용자 존재 여부 확인 및 재생성
export async function ensureUserExists(prisma, userId) {
  if (!userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (user) {
      return user;
    }

    // 사용자가 없으면 새로 생성
    console.warn(`User ${userId} not found, creating new user`);
    return await createTestUser(prisma);
  } catch (error) {
    console.warn(`Error checking user ${userId}:`, error.message);
    // 에러 발생시 새 사용자 생성
    return await createTestUser(prisma);
  }
}

// 룸 존재 여부 확인 및 재생성
export async function ensureRoomExists(prisma, roomId, hostId = null) {
  if (!roomId) return null;

  try {
    const room = await prisma.gameRoom.findUnique({
      where: { id: roomId },
    });

    if (room) {
      return room;
    }

    // 룸이 없으면 새로 생성
    console.warn(`Room ${roomId} not found, creating new room`);
    const host = hostId ? await ensureUserExists(prisma, hostId) : await createTestUser(prisma);
    return await createTestGameRoom(prisma, host.id);
  } catch (error) {
    console.warn(`Error checking room ${roomId}:`, error.message);
    // 에러 발생시 새 룸 생성
    const host = hostId ? await ensureUserExists(prisma, hostId) : await createTestUser(prisma);
    return await createTestGameRoom(prisma, host.id);
  }
}

// 테스트 사용자 ID 재검증 (테스트 중 삭제된 경우 재생성)
export async function validateTestUser(prisma, user) {
  if (!user || !user.id) {
    return await createTestUser(prisma);
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (existingUser) {
      return existingUser;
    }

    // 사용자가 삭제되었으면 같은 정보로 재생성
    console.warn(`Recreating deleted user ${user.id}`);
    return await createTestUser(prisma, {
      email: user.email,
      username: user.username,
      nickname: user.nickname,
    });
  } catch (error) {
    console.warn("Error validating user:", error.message);
    return await createTestUser(prisma);
  }
}
