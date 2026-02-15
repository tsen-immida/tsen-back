// src/modules/game/service/pongGameSocketHandler.js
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

function createInitialState() {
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

export function registerPongGameSocket(io) {
  // 상태는 네임스페이스별로 관리
  let state = createInitialState();
  const playerMap = new Map();
  let gameLoop = null;
  let gameRunning = false;
  let globalIndex = 0;
  let GOAL = 5;
  let SPEED = 5;
  const tournament = { match: [], winners: [] };

  io.on("connection", socket => {
    if (!playerMap.has(socket.id)) {
      playerMap.set(socket.id, ++globalIndex);
    }
    const playerNum = playerMap.get(socket.id);

    socket.emit("init", { ...state, playerNum });
    updateAllPlayers();

    io.emit("configUpdated", { goal: GOAL, speed: SPEED });

    socket.on("move", ({ role, y }) => {
      if (!gameRunning) return;
      if (role === ROLE.P1) state.p1.y = y;
      if (role === ROLE.P2) state.p2.y = y;
    });

    socket.on("setconfig", data => {
      GOAL = data.goal;
      SPEED = data.speed;
      state.ball.speed = SPEED;
      io.emit("configUpdated", { goal: GOAL, speed: SPEED });
    });

    socket.on("startGame", () => {
      if (gameRunning) return;
      if (playerMap.size >= 2) {
        gameRunning = true;
        resetGameState();
        startGameLoop();
        io.emit("hideStartButton");
      }
    });

    socket.on("restartGame", () => {
      stopGameLoop();
      resetGameState();
      updateAllPlayers();
    });

    socket.on("disconnect", () => {
      playerMap.delete(socket.id);
      if (playerMap.size < 2) {
        stopGameLoop();
        resetGameState();
      }
      updateAllPlayers();
    });
  });

  function updateAllPlayers() {
    const ids = Array.from(playerMap.keys());
    if (tournament.winners.length > 0) {
      tournament.match = [...tournament.winners];
    } else {
      tournament.match = [...ids];
    }
    const p1Id = tournament.match[0];
    const p2Id = tournament.match[1];
    const hostId = ids[0];

    ids.forEach(id => {
      let role = ROLE.SPECTATOR;
      if (id === p1Id) role = ROLE.P1;
      else if (id === p2Id) role = ROLE.P2;
      const isHost = id === hostId;
      if (isHost && role === ROLE.SPECTATOR) role = ROLE.HOST;

      io.to(id).emit("updatePlayerIndex", {
        role,
        playerNum: playerMap.get(id),
      });

      if (isHost && !gameRunning) {
        io.to(id).emit("showSetting");
        io.to(id).emit("showStartButton");
      }
    });
  }

  function resetBall() {
    state.ball.x = CANVAS_WIDTH / 2;
    state.ball.y = CANVAS_HEIGHT / 2;
    state.ball.dx = Math.random() > 0.5 ? 1 : -1;
    state.ball.dy = Math.random() > 0.5 ? 1 : -1;
    state.ball.speed = SPEED;
  }

  function resetGameState() {
    const freshState = createInitialState();
    state = { ...state, ...freshState, ball: { ...freshState.ball, speed: SPEED } };
  }

  function startGameLoop() {
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(() => {
      updatePhysics();
      io.emit("state", state);
    }, 1000 / 60);
  }

  function stopGameLoop() {
    if (gameLoop) {
      clearInterval(gameLoop);
      gameLoop = null;
    }
    gameRunning = false;
  }

  function updatePhysics() {
    state.ball.x += state.ball.dx * state.ball.speed;
    state.ball.y += state.ball.dy * state.ball.speed;
    if (state.ball.y + state.ball.radius > CANVAS_HEIGHT || state.ball.y - state.ball.radius < 0) {
      state.ball.dy *= -1;
    }
    if (
      state.ball.x - state.ball.radius < state.p1.x + PADDLE_WIDTH &&
      state.ball.y > state.p1.y &&
      state.ball.y < state.p1.y + PADDLE_HEIGHT
    ) {
      state.ball.dx = Math.abs(state.ball.dx);
    }
    if (
      state.ball.x + state.ball.radius > state.p2.x &&
      state.ball.y > state.p2.y &&
      state.ball.y < state.p2.y + PADDLE_HEIGHT
    ) {
      state.ball.dx = -Math.abs(state.ball.dx);
    }
    if (state.ball.x < 0) {
      state.p2.score++;
      checkMatchEnd();
      resetBall();
    } else if (state.ball.x > CANVAS_WIDTH) {
      state.p1.score++;
      checkMatchEnd();
      resetBall();
    }
  }

  function checkMatchEnd() {
    if (state.p1.score >= GOAL || state.p2.score >= GOAL) {
      const p1Id = tournament.match.shift();
      const p2Id = tournament.match.shift();
      const winnerId = state.p1.score >= GOAL ? p1Id : p2Id;
      tournament.winners.push(winnerId);
      stopGameLoop();
      io.emit("gameOver", { winnerNum: playerMap.get(winnerId) });
      if (tournament.match.length === 0) {
        if (tournament.winners.length === 1) {
          io.emit("TournamentSet", { champion: playerMap.get(winnerId) });
          tournament.winners = [];
        } else {
          tournament.match = [...tournament.winners];
          tournament.winners = [];
        }
      }
    }
  }
}
