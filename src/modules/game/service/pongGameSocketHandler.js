import { fi } from "@faker-js/faker";
import jwt from "jsonwebtoken";

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 100;

const ROLE = {
  SPECTATOR: 0,
  P1: 1,
  P2: 2,
  HOST: 3,
};

class PongGameServer {
  constructor(io, prismaClient) {
    this.io = io;
    this.prisma = prismaClient;
    this.state = this.createInitialState();
    this.playerMap = new Map(); // userId -> { socketId, playerNum, role }
    this.socketIdToUserId = new Map(); // socket.id -> userId
    this.gameLoop = null;
    this.gameRunning = false;
    this.globalIndex = 0;
    this.GOAL = 5;
    this.SPEED = 5;
    this.roomId = null;
    this.gameStartedAt = null;
    this.gameFinishedAt = null;
    this.setupSocketEvents();
  }

  createInitialState() {
    return {
      ball: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, radius: 10, speed: 5, dx: 1, dy: 1 },
      p1: { x: 0, y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2, score: 0 },
      p2: { x: CANVAS_WIDTH - PADDLE_WIDTH, y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2, score: 0 },
      paddle: { width: PADDLE_WIDTH, height: PADDLE_HEIGHT },
    };
  }

  setupSocketEvents() {
    this.io.on("connection", socket => {
      socket.on("auth", async token => {
        let userId;
        try {
          const jwtSecret = process.env.JWT_SECRET || "your-secret-key-change-this-in-production";
          const cleanToken = token.startsWith("Bearer ") ? token.split(" ")[1] : token;
          const decoded = jwt.verify(cleanToken, jwtSecret);
          userId = decoded.userId || decoded.id;

          for (const [sid, uid] of this.socketIdToUserId.entries()) {
            if (uid === userId && sid !== socket.id) {
              this.io.to(sid).emit("unauthorized");
              this.socketIdToUserId.delete(sid);
            }
          }

          this.socketIdToUserId.set(socket.id, userId);

          if (!this.playerMap.has(userId)) {
            this.globalIndex++;
            this.playerMap.set(userId, { socketId: socket.id, playerNum: this.globalIndex, role: ROLE.SPECTATOR });
          } else {
            this.playerMap.get(userId).socketId = socket.id;
          }

          const player = this.playerMap.get(userId);
          socket.emit("authenticated", { playerNum: player.playerNum });
          socket.emit("init", { ...this.state, playerNum: player.playerNum, role: player.role });

          this.updateAllPlayers();
        } catch (err) {
          console.error("[Auth] Error:", err.message);
          socket.emit(err.name === "TokenExpiredError" ? "token_expired" : "unauthorized");
          setTimeout(() => socket.disconnect(), 1000);
        }
      });

      socket.on("move", ({ role, y }) => {
        if (!this.gameRunning) return;
        if (role === ROLE.P1) this.state.p1.y = y;
        else if (role === ROLE.P2) this.state.p2.y = y;
      });

      socket.on("startGame", async () => {
        if (this.gameRunning || this.playerMap.size < 2) return;
        this.gameRunning = true;
        this.resetGameState();
        this.startGameLoop();
        this.io.emit("hideStartButton");

        this.roomId = await this.extractRoomId();
        if (this.roomId) {
          await this.createGameHistory(this.roomId);
        }
        this.gameStartedAt = new Date(); // Track game start time
      });

      socket.on("disconnect", () => {
        const userId = this.socketIdToUserId.get(socket.id);
        if (userId) {
          this.playerMap.delete(userId);
          this.socketIdToUserId.delete(socket.id);
        }
        if (this.playerMap.size < 2) this.stopGameLoop();
        this.updateAllPlayers();
      });
    });
  }

  updateAllPlayers() {
    const players = Array.from(this.playerMap.entries());
    players.forEach(([userId, player], index) => {
      let role = ROLE.SPECTATOR;
      if (index === 0) role = ROLE.P1;
      else if (index === 1) role = ROLE.P2;

      player.role = role;
      this.io.to(player.socketId).emit("updatePlayerIndex", { role, playerNum: player.playerNum });

      if (index === 0 && !this.gameRunning && players.length >= 2) {
        this.io.to(player.socketId).emit("showStartButton");
      }
    });
  }

  startGameLoop() {
    if (this.gameLoop) clearInterval(this.gameLoop);
    this.gameStartedAt = new Date(); // 게임 시작 시간 기록
    this.gameLoop = setInterval(() => {
      this.updatePhysics();
      this.io.emit("state", this.state);
    }, 1000 / 60);
  }

  stopGameLoop() {
    if (!this.gameRunning) return;

    clearInterval(this.gameLoop);
    this.gameLoop = null;
    this.gameRunning = false;

    this.gameFinishedAt = new Date(); // Track game end time

    const { p1, p2 } = this.state;
    const winnerNum = p1.score >= this.GOAL ? 1 : 2;

    this.io.emit("gameOver", { winnerNum, p1Score: p1.score, p2Score: p2.score });

    const p1UserId = this.getPlayerUserId(ROLE.P1);
    const p2UserId = this.getPlayerUserId(ROLE.P2);

    if (this.roomId) {
      this.handlePostGame(this.roomId, {
        p1UserId,
        p2UserId,
        p1Score: p1.score,
        p2Score: p2.score,
        winnerNum,
        startedAt: this.gameStartedAt,
        finishedAt: this.gameFinishedAt,
      });
    }
  }

  async handlePostGame(roomId, gameData) {
    // 1. 전적 저장 (트랜잭션)
    await this.saveGameResult({ ...gameData, roomId });
    // 2. 방 정리 (데이터 삭제)
    await this.deleteGameRoom(roomId);
  }

  async saveGameResult({ p1UserId, p2UserId, p1Score, p2Score, winnerNum, roomId, startedAt, finishedAt }) {
    if (!this.prisma || !roomId || !p1UserId || !p2UserId) return;

    try {
      const winnerId = winnerNum === 1 ? p1UserId : p2UserId;
      const loserId = winnerNum === 1 ? p2UserId : p1UserId;
      const duration = startedAt && finishedAt ? finishedAt - startedAt : null;

      await this.prisma.$transaction([
        // 라운드 결과 생성
        this.prisma.round.create({
          data: {
            roomId,
            player1Id: p1UserId,
            player2Id: p2UserId,
            player1Score: p1Score,
            player2Score: p2Score,
            status: "FINISHED",
            depth: 0,
            startedAt: startedAt || new Date(Date.now() - 300000),
            finishedAt: finishedAt || new Date(),
          },
        }),
        // 승자 통계 업데이트
        this.prisma.userStats.upsert({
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
        // 패자 통계 업데이트
        this.prisma.userStats.upsert({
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
        // 전체 게임 히스토리 종료 처리
        this.prisma.gameHistory.update({
          where: { roomId },
          data: {
            winnerId,
            status: "FINISHED",
            finishedAt: finishedAt || new Date(),
            duration,
          },
        }),
      ]);
      console.log(`[DB] Game result saved for Room ${roomId}`);
    } catch (err) {
      console.error("[DB] Save result error:", err);
    }
  }

  async deleteGameRoom(roomId) {
    if (!this.prisma || !roomId) return;
    try {
      // 1. Player 레코드 삭제 (ALREADY_IN_ROOM 방지)
      await this.prisma.player.deleteMany({
        where: { roomId },
      });
      console.log(`[DB] Players removed from Room ${roomId}`);

      // 2. 방 상태를 FINISHED로 변경
      const { count } = await this.prisma.gameRoom.updateMany({
        where: {
          id: roomId,
          status: { not: "FINISHED" },
        },
        data: {
          isClosed: true,
          status: "FINISHED",
          updatedAt: new Date(),
        },
      });

      if (count > 0) {
        console.log(`[DB] Room ${roomId} has been closed. History is preserved.`);
      }
    } catch (err) {
      console.error(`[DB] Cleanup error:`, err);
    }
  }

  async extractRoomId() {
    const p1UserId = this.getPlayerUserId(ROLE.P1);
    if (!p1UserId || !this.prisma) return null;
    const player = await this.prisma.player.findFirst({
      where: { userId: p1UserId },
      select: { roomId: true },
    });
    return player?.roomId || null;
  }

  async createGameHistory(roomId) {
    try {
      const existing = await this.prisma.gameHistory.findUnique({ where: { roomId } });
      if (!existing) {
        await this.prisma.gameHistory.create({
          data: { roomId, startedAt: new Date(), status: "IN_PROGRESS", totalRounds: 1 },
        });
      }
    } catch (err) {
      console.error("[DB] Create history error:", err);
    }
  }

  getPlayerUserId(role) {
    for (const [userId, player] of this.playerMap.entries()) {
      if (player.role === role) return userId;
    }
    return null;
  }

  updatePhysics() {
    const { ball, p1, p2 } = this.state;
    ball.x += ball.dx * ball.speed;
    ball.y += ball.dy * ball.speed;

    if (ball.y <= 0 || ball.y >= CANVAS_HEIGHT) ball.dy *= -1;

    if (ball.x < PADDLE_WIDTH && ball.y > p1.y && ball.y < p1.y + PADDLE_HEIGHT) ball.dx = Math.abs(ball.dx);
    if (ball.x > CANVAS_WIDTH - PADDLE_WIDTH && ball.y > p2.y && ball.y < p2.y + PADDLE_HEIGHT)
      ball.dx = -Math.abs(ball.dx);

    if (ball.x < 0) {
      p2.score++;
      this.resetBall();
    } else if (ball.x > CANVAS_WIDTH) {
      p1.score++;
      this.resetBall();
    }

    if (p1.score >= this.GOAL || p2.score >= this.GOAL) {
      this.stopGameLoop();
    }
  }

  resetBall() {
    this.state.ball.x = CANVAS_WIDTH / 2;
    this.state.ball.y = CANVAS_HEIGHT / 2;
    this.state.ball.dx *= -1;
  }

  resetGameState() {
    this.state.p1.score = 0;
    this.state.p2.score = 0;
    this.resetBall();
  }
}

export function registerPongGameSocket(io, prismaClient) {
  new PongGameServer(io, prismaClient);
}
