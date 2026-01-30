import { PrismaClient } from "@prisma/client";
import { faker } from "@faker-js/faker";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Constants
const CONFIG = {
  TOURNAMENT_SIZES: [2, 4, 8],
  GAME_STATUSES: ["WAITING", "IN_PROGRESS", "FINISHED", "CANCELLED"],
  ROUND_STATUSES: ["PENDING", "ONGOING", "FINISHED", "ABORTED"],
  FRIEND_STATUSES: ["PENDING", "ACCEPTED", "DECLINED", "BLOCKED"],
  COUNTS: {
    USERS: 25,
    ROOMS: 20,
    FRIENDSHIPS: 60,
  },
};

// Utility functions
const getRandomItem = (array) =>
  array[faker.number.int({ min: 0, max: array.length - 1 })];
const getRandomBool = (probability = 0.5) =>
  faker.datatype.boolean(probability);
const getRandomInt = (min, max) => faker.number.int({ min, max });

// Generate unique values
const generateUniqueValue = (generator, usedSet, maxAttempts = 100) => {
  let attempts = 0;
  let value;
  do {
    value = generator();
    attempts++;
  } while (usedSet.has(value) && attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    throw new Error("Unable to generate unique value");
  }

  usedSet.add(value);
  return value;
};

// Data generators
const generators = {
  async *users(count, hashedPassword) {
    const usedEmails = new Set();
    const usedNicknames = new Set();

    for (let i = 0; i < count; i++) {
      yield {
        email: generateUniqueValue(
          () => faker.internet.email().toLowerCase(),
          usedEmails,
        ),
        nickname: generateUniqueValue(
          () => faker.internet.username(),
          usedNicknames,
        ),
        password: hashedPassword,
      };
    }
  },

  *userStats(users) {
    for (const user of users) {
      const totalGames = getRandomInt(0, 50);
      const leftWins = getRandomInt(0, Math.floor(totalGames * 0.6));
      const leftLosses = totalGames - leftWins;
      const rightWins = getRandomInt(0, totalGames * 2);
      const rightLosses = getRandomInt(0, totalGames * 2);
      const championships = getRandomInt(0, Math.floor(leftWins * 0.3));

      yield {
        userId: user.id,
        leftWins,
        leftLosses,
        rightWins,
        rightLosses,
        championships,
        totalGames,
      };
    }
  },

  *gameRooms(users, count) {
    for (let i = 0; i < count; i++) {
      const isPublic = getRandomBool(0.7);
      yield {
        hostId: getRandomItem(users).id,
        maxUser: getRandomItem(CONFIG.TOURNAMENT_SIZES),
        isPublic,
        password: isPublic ? null : faker.internet.password({ length: 6 }),
        isClosed: getRandomBool(0.3),
      };
    }
  },

  *players(gameRooms, users) {
    for (const room of gameRooms) {
      const playerCount = getRandomInt(2, Math.min(room.maxUser, users.length));
      const shuffledUsers = faker.helpers.shuffle([...users]);

      // Host first
      yield { userId: room.hostId, roomId: room.id, isReady: true };

      // Other players
      let addedCount = 1;
      for (const user of shuffledUsers) {
        if (user.id !== room.hostId && addedCount < playerCount) {
          yield {
            userId: user.id,
            roomId: room.id,
            isReady: getRandomBool(0.6),
          };
          addedCount++;
        }
      }
    }
  },

  *rounds(gameRooms, players) {
    for (const room of gameRooms) {
      const roomPlayers = players.filter((p) => p.roomId === room.id);
      if (roomPlayers.length < 2) continue;

      const roundCount = getRandomInt(1, 3);
      for (let depth = roundCount - 1; depth >= 0; depth--) {
        const playersInDepth = Math.min(
          Math.pow(2, depth + 1),
          roomPlayers.length,
        );
        const roundsInDepth = Math.floor(playersInDepth / 2);

        for (let i = 0; i < roundsInDepth; i++) {
          const player1 = roomPlayers[i * 2];
          const player2 = roomPlayers[i * 2 + 1] || null;

          yield {
            roomId: room.id,
            player1Id: player1.userId,
            player2Id: player2?.userId || null,
            player1Score: getRandomInt(0, 10),
            player2Score: player2 ? getRandomInt(0, 10) : null,
            depth,
            status: getRandomItem(CONFIG.ROUND_STATUSES),
            startedAt: getRandomBool(0.7) ? faker.date.past() : null,
            finishedAt: getRandomBool(0.5) ? faker.date.recent() : null,
          };
        }
      }
    }
  },

  *gameHistories(gameRooms, users) {
    for (const room of gameRooms) {
      if (getRandomBool(0.6)) {
        const winner = getRandomBool(0.8) ? getRandomItem(users) : null;
        const startedAt = faker.date.past();
        const finishedAt = getRandomBool(0.7)
          ? faker.date.between({ from: startedAt, to: new Date() })
          : null;

        yield {
          roomId: room.id,
          winnerId: winner?.id || null,
          startedAt,
          finishedAt,
          duration: finishedAt
            ? Math.floor((finishedAt - startedAt) / 1000)
            : null,
          totalRounds: getRandomInt(1, 8),
          status: getRandomItem(CONFIG.GAME_STATUSES),
        };
      }
    }
  },

  *friends(users, count) {
    const usedPairs = new Set();
    let created = 0;

    while (created < count) {
      const requester = getRandomItem(users);
      const receiver = getRandomItem(users);

      if (requester.id === receiver.id) continue;

      const pairKey1 = `${requester.id}-${receiver.id}`;
      const pairKey2 = `${receiver.id}-${requester.id}`;

      if (usedPairs.has(pairKey1) || usedPairs.has(pairKey2)) continue;

      usedPairs.add(pairKey1);
      usedPairs.add(pairKey2);

      yield {
        requesterId: requester.id,
        receiverId: receiver.id,
        status: getRandomItem(CONFIG.FRIEND_STATUSES),
        createdAt: faker.date.past(),
      };

      created++;
    }
  },
};

// Database operations
const dbOperations = {
  async cleanup() {
    console.log("Cleaning existing data...");
    const tables = [
      "round",
      "gameHistory",
      "player",
      "gameRoom",
      "friend",
      "userStats",
      "user",
    ];
    for (const table of tables) {
      await prisma[table].deleteMany();
    }
  },

  async createData(type, generatorFunc, options = {}) {
    console.log(`Creating ${type}...`);
    const data = [];

    // Handle async generator
    if (generatorFunc.constructor.name === "AsyncGeneratorFunction") {
      for await (const item of generatorFunc) {
        data.push(item);
      }
    }
    // Handle regular generator
    else if (typeof generatorFunc[Symbol.iterator] === "function") {
      for (const item of generatorFunc) {
        data.push(item);
      }
    }
    // Handle async iterator
    else if (typeof generatorFunc[Symbol.asyncIterator] === "function") {
      for await (const item of generatorFunc) {
        data.push(item);
      }
    }
    // Handle regular function that returns array
    else {
      const result = await generatorFunc;
      data.push(...(Array.isArray(result) ? result : [result]));
    }

    if (data.length === 0) {
      console.log(`No data to create for ${type}`);
      return [];
    }

    await prisma[type].createMany({ data, ...options });
    const result = await prisma[type].findMany();
    console.log(`Created ${result.length} ${type}`);
    return result;
  },

  printSummary(data) {
    console.log("Seeding completed successfully!");
    console.log("Summary:");
    Object.entries(data).forEach(([key, value]) => {
      console.log(`   ${key}: ${Array.isArray(value) ? value.length : value}`);
    });
  },
};

async function main() {
  console.log("Starting advanced database seeding...");

  try {
    await dbOperations.cleanup();

    const hashedPassword = await bcrypt.hash("password123", 10);
    console.log("Hashing passwords...");

    const users = await dbOperations.createData(
      "user",
      generators.users(CONFIG.COUNTS.USERS, hashedPassword),
    );
    const userStats = await dbOperations.createData(
      "userStats",
      generators.userStats(users),
    );
    const gameRooms = await dbOperations.createData(
      "gameRoom",
      generators.gameRooms(users, CONFIG.COUNTS.ROOMS),
    );
    const players = await dbOperations.createData(
      "player",
      generators.players(gameRooms, users),
      { skipDuplicates: true },
    );
    const rounds = await dbOperations.createData(
      "round",
      generators.rounds(gameRooms, players),
    );
    const gameHistories = await dbOperations.createData(
      "gameHistory",
      generators.gameHistories(gameRooms, users),
    );
    const friends = await dbOperations.createData(
      "friend",
      generators.friends(users, CONFIG.COUNTS.FRIENDSHIPS),
      { skipDuplicates: true },
    );

    dbOperations.printSummary({
      Users: users,
      "Game Rooms": gameRooms,
      "Players in Rooms": players,
      "Tournament Rounds": rounds,
      "Game Histories": gameHistories,
      Friendships: friends,
      "User Stats": userStats,
    });
  } catch (error) {
    console.error("Seeding failed:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error("Fatal error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log("Database connection closed");
  });
