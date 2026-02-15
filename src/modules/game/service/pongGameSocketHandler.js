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
  constructor(io) {
    this.io = io;
    this.state = this.createInitialState();
    this.playerMap = new Map(); // userId -> { socketId, playerNum, role }
    this.socketIdToUserId = new Map(); // socket.id -> userId
    this.gameLoop = null;
    this.gameRunning = false;
    this.globalIndex = 0;
    this.GOAL = 5;
    this.SPEED = 5;
    this.tournament = { match: [], winners: [], bracket: [] };
    this.setupSocketEvents();
  }

  createInitialState() {
    return {
      ball: {
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 2,
        radius: 10,
        speed: 5,
        dx: 1,
        dy: 1,
      },
      p1: { x: 0, y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2, score: 0 },
      p2: { x: CANVAS_WIDTH - PADDLE_WIDTH, y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2, score: 0 },
      paddle: { width: PADDLE_WIDTH, height: PADDLE_HEIGHT },
    };
  }

  setupSocketEvents() {
    this.io.on("connection", socket => {
      // 프론트에서 JWT를 보내는 auth 이벤트 처리
      socket.on("auth", token => {
        let userId;
        try {
          if (!token) throw new Error("Token required");
          const jwtSecret = process.env.JWT_SECRET || "your-secret-key-change-this-in-production";
          const decoded = jwt.verify(token, jwtSecret);
          userId = decoded.userId;
        } catch (err) {
          socket.emit("authError", { message: "Invalid token" });
          socket.disconnect();
          return;
        }
        // userId로 playerMap 관리
        this.socketIdToUserId.set(socket.id, userId);
        if (!this.playerMap.has(userId)) {
          this.globalIndex++;
          this.playerMap.set(userId, { socketId: socket.id, playerNum: this.globalIndex, role: ROLE.SPECTATOR });
        } else {
          // 새로고침 시 기존 정보 유지, socketId만 갱신
          const player = this.playerMap.get(userId);
          player.socketId = socket.id;
        }
        const player = this.playerMap.get(userId);
        socket.emit("init", { ...this.state, playerNum: player.playerNum, role: player.role });
        this.updateAllPlayers();
        socket.emit("configUpdated", { goal: this.GOAL, speed: this.SPEED });
      });

      socket.on("move", ({ role, y }) => {
        const userId = this.socketIdToUserId.get(socket.id);
        if (!this.gameRunning || !userId) return;
        if (role === ROLE.P1 && this.state.p1.y !== y) {
          this.state.p1.y = y;
        } else if (role === ROLE.P2 && this.state.p2.y !== y) {
          this.state.p2.y = y;
        }
      });

      socket.on("setconfig", data => {
        if (typeof data.goal === "number" && data.goal > 0) this.GOAL = data.goal;
        if (typeof data.speed === "number" && data.speed > 0) this.SPEED = data.speed;
        this.state.ball.speed = this.SPEED;
        this.io.emit("configUpdated", { goal: this.GOAL, speed: this.SPEED });
      });

      socket.on("startGame", () => {
        if (this.gameRunning || this.playerMap.size < 2) return;
        this.gameRunning = true;
        this.resetGameState();
        this.startGameLoop();
        this.io.emit("hideStartButton");
      });

      socket.on("restartGame", () => {
        this.stopGameLoop();
        this.resetGameState();
        this.updateAllPlayers();
      });

      socket.on("disconnect", () => {
        const userId = this.socketIdToUserId.get(socket.id);
        this.socketIdToUserId.delete(socket.id);
        if (userId) {
          this.playerMap.delete(userId);
        }
        if (this.playerMap.size < 2) {
          this.stopGameLoop();
          this.resetGameState();
        }
        this.updateAllPlayers();
      });
    });
  }

  updateAllPlayers() {
    const userIds = Array.from(this.playerMap.keys());
    if (this.tournament.winners.length > 0) {
      this.tournament.match = [...this.tournament.winners];
    } else {
      this.tournament.match = [...userIds];
    }
    const p1Id = this.tournament.match[0];
    const p2Id = this.tournament.match[1];
    const hostId = userIds[0];
    userIds.forEach(userId => {
      let role = ROLE.SPECTATOR;
      if (userId === p1Id) role = ROLE.P1;
      else if (userId === p2Id) role = ROLE.P2;
      const isHost = userId === hostId;
      if (isHost && role === ROLE.SPECTATOR) role = ROLE.HOST;
      const player = this.playerMap.get(userId);
      player.role = role;
      this.io.to(player.socketId).emit("updatePlayerIndex", {
        role,
        playerNum: player.playerNum,
      });
      if (isHost && !this.gameRunning) {
        this.io.to(player.socketId).emit("showSetting");
        this.io.to(player.socketId).emit("showStartButton");
      }
    });
  }

  resetBall() {
    this.state.ball.x = CANVAS_WIDTH / 2;
    this.state.ball.y = CANVAS_HEIGHT / 2;
    this.state.ball.dx = Math.random() > 0.5 ? 1 : -1;
    this.state.ball.dy = Math.random() > 0.5 ? 1 : -1;
    this.state.ball.speed = this.SPEED;
  }

  resetGameState() {
    const freshState = this.createInitialState();
    this.state = { ...this.state, ...freshState, ball: { ...freshState.ball, speed: this.SPEED } };
    this.io.emit("state", this.state);
  }

  startGameLoop() {
    if (this.gameLoop) clearTimeout(this.gameLoop);
    const tick = () => {
      if (!this.gameRunning) return;
      this.updatePhysics();
      this.io.emit("state", this.state);
      this.gameLoop = setTimeout(tick, 1000 / 60);
    };
    tick();
  }

  stopGameLoop() {
    if (this.gameLoop) {
      clearTimeout(this.gameLoop);
      this.gameLoop = null;
    }
    this.gameRunning = false;
  }

  updatePhysics() {
    this.state.ball.x += this.state.ball.dx * this.state.ball.speed;
    this.state.ball.y += this.state.ball.dy * this.state.ball.speed;
    // 천장/바닥 충돌
    if (this.state.ball.y + this.state.ball.radius > CANVAS_HEIGHT || this.state.ball.y - this.state.ball.radius < 0) {
      this.state.ball.dy *= -1;
    }
    // 패들 충돌 (P1)
    if (
      this.state.ball.x - this.state.ball.radius < this.state.p1.x + PADDLE_WIDTH &&
      this.state.ball.y > this.state.p1.y &&
      this.state.ball.y < this.state.p1.y + PADDLE_HEIGHT
    ) {
      this.state.ball.dx = Math.abs(this.state.ball.dx);
    }
    // 패들 충돌 (P2)
    if (
      this.state.ball.x + this.state.ball.radius > this.state.p2.x &&
      this.state.ball.y > this.state.p2.y &&
      this.state.ball.y < this.state.p2.y + PADDLE_HEIGHT
    ) {
      this.state.ball.dx = -Math.abs(this.state.ball.dx);
    }
    // 득점 체크
    if (this.state.ball.x < 0) {
      this.state.p2.score++;
      this.checkMatchEnd();
      this.resetBall();
    } else if (this.state.ball.x > CANVAS_WIDTH) {
      this.state.p1.score++;
      this.checkMatchEnd();
      this.resetBall();
    }
  }

  checkMatchEnd() {
    if (this.state.p1.score >= this.GOAL || this.state.p2.score >= this.GOAL) {
      const p1Id = this.tournament.match.shift();
      const p2Id = this.tournament.match.shift();
      const winnerId = this.state.p1.score >= this.GOAL ? p1Id : p2Id;
      this.tournament.winners.push(winnerId);
      this.tournament.bracket.push({
        winnerId,
        p1Id,
        p2Id,
        p1Score: this.state.p1.score,
        p2Score: this.state.p2.score,
        timestamp: new Date().toISOString(),
      });
      this.stopGameLoop();
      this.io.emit("gameOver", { winnerNum: this.playerMap.get(winnerId)?.playerNum });
      // 토너먼트 결과 전송
      this.io.emit("tournamentResult", {
        champion: this.playerMap.get(winnerId)?.playerNum,
        bracket: this.tournament.bracket,
      });
      if (this.tournament.match.length === 0) {
        if (this.tournament.winners.length === 1) {
          this.io.emit("TournamentSet", { champion: this.playerMap.get(winnerId)?.playerNum });
          this.tournament.winners = [];
          this.tournament.bracket = [];
        } else {
          this.tournament.match = [...this.tournament.winners];
          this.tournament.winners = [];
        }
      }
    }
  }
}

export function registerPongGameSocket(io) {
  new PongGameServer(io);
}
