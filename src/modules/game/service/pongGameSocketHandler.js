import jwt from "jsonwebtoken";

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 100;

const ROLE = {
  SPECTATOR: 0,
  P1: 1,
  P2: 2,
};

class PongGameServer {
  constructor(io) {
    this.io = io;
    this.state = this.createInitialState();
    this.playerMap = new Map(); // userId -> { socketId, playerNum, role }
    this.socketIdToUserId = new Map(); // socket.id -> userId
    this.gameLoop = null;
    this.gameRunning = false;
    this.globalIndex = 0;
    this.GOAL = 5;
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

          // 동일 유저의 기존 소켓 연결 해제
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

      socket.on("startGame", () => {
        if (this.gameRunning || this.playerMap.size < 2) return;
        this.gameRunning = true;
        this.resetGameState();
        this.startGameLoop();
        this.io.emit("hideStartButton");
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

    const { p1, p2 } = this.state;
    const winnerNum = p1.score >= this.GOAL ? 1 : 2;

    // DB 저장은 프론트에서 /v1/game/rooms/:roomId/result API 호출로 처리
    this.io.emit("gameOver", { winnerNum, p1Score: p1.score, p2Score: p2.score });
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

// prismaClient 파라미터는 app.js 호환성을 위해 유지 (내부 미사용)
export function registerPongGameSocket(io, prismaClient) {
  new PongGameServer(io);
}
