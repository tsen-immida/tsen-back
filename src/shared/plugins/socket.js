import fastifyPlugin from "fastify-plugin";
import fastifyWebSocket from "@fastify/websocket";
import jwt from "jsonwebtoken";

/**
 * WebSocket 서버 플러그인
 * 게임 룸 관련 실시간 통신을 담당
 */
async function websocketPlugin(fastify) {
  // WebSocket 플러그인 등록
  await fastify.register(fastifyWebSocket);

  // 연결된 클라이언트들을 관리하는 Map
  const connectedClients = new Map(); // userId -> { socket, roomId }
  const roomClients = new Map(); // roomId -> Set of userIds

  /**
   * 특정 룸의 모든 클라이언트에게 메시지 브로드캐스트
   */
  function broadcastToRoom(roomId, eventType, data) {
    const clients = roomClients.get(roomId);
    if (!clients) return;

    const message = JSON.stringify({
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
    });

    clients.forEach((userId) => {
      const client = connectedClients.get(userId);
      if (client && client.socket.readyState === client.socket.OPEN) {
        client.socket.send(message);
      }
    });
  }

  /**
   * 모든 클라이언트에게 메시지 브로드캐스트
   */
  function broadcast(eventType, data) {
    const message = JSON.stringify({
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
    });

    connectedClients.forEach((client) => {
      if (client.socket.readyState === client.socket.OPEN) {
        client.socket.send(message);
      }
    });
  }

  /**
   * 특정 사용자에게 메시지 전송
   */
  function sendToUser(userId, eventType, data) {
    const client = connectedClients.get(userId);
    if (client && client.socket.readyState === client.socket.OPEN) {
      const message = JSON.stringify({
        type: eventType,
        data,
        timestamp: new Date().toISOString(),
      });
      client.socket.send(message);
    }
  }

  /**
   * 사용자를 룸에 참가시킴
   */
  function joinRoom(userId, roomId) {
    if (!roomClients.has(roomId)) {
      roomClients.set(roomId, new Set());
    }
    roomClients.get(roomId).add(userId);

    const client = connectedClients.get(userId);
    if (client) {
      client.roomId = roomId;
    }
  }

  /**
   * 사용자를 룸에서 제거
   */
  function leaveRoom(userId, roomId) {
    const clients = roomClients.get(roomId);
    if (clients) {
      clients.delete(userId);
      if (clients.size === 0) {
        roomClients.delete(roomId);
      }
    }

    const client = connectedClients.get(userId);
    if (client && client.roomId === roomId) {
      client.roomId = null;
    }
  }

  /**
   * 클라이언트 연결 해제 처리
   */
  function handleDisconnect(userId) {
    const client = connectedClients.get(userId);
    if (client && client.roomId) {
      leaveRoom(userId, client.roomId);

      // 룸에서 나간 것을 다른 플레이어들에게 알림
      broadcastToRoom(client.roomId, "room:player_disconnected", {
        userId,
        roomId: client.roomId,
      });
    }
    connectedClients.delete(userId);
  }

  // WebSocket 라우트 등록
  fastify.get("/ws", { websocket: true }, (connection, req) => {
    const { socket } = connection;
    let userId = null;
    let isAuthenticated = false;

    // 연결 시 인증 대기
    socket.send(
      JSON.stringify({
        type: "connection:established",
        data: {
          message: "WebSocket connection established. Please authenticate.",
        },
        timestamp: new Date().toISOString(),
      }),
    );

    socket.on("message", async (message) => {
      try {
        const data = JSON.parse(message.toString());

        // 인증되지 않은 상태에서는 인증 메시지만 처리
        if (!isAuthenticated && data.type !== "auth:authenticate") {
          socket.send(
            JSON.stringify({
              type: "error",
              data: { message: "Authentication required" },
              timestamp: new Date().toISOString(),
            }),
          );
          return;
        }

        switch (data.type) {
          case "auth:authenticate":
            try {
              let token = data.token;
              if (!token) {
                throw new Error("Token is required");
              }

              // Bearer 접두사 제거
              if (token.startsWith("Bearer ")) {
                token = token.substring(7);
              }

              // JWT 토큰 직접 검증 (WebSocket용 - jsonwebtoken 라이브러리 사용)
              const jwtSecret = process.env.JWT_SECRET;
              if (!jwtSecret) {
                fastify.log.error(
                  "JWT_SECRET environment variable is not set; refusing to verify JWT",
                );
                throw new Error("Internal server configuration error");
              }
              const decoded = jwt.verify(token, jwtSecret);

              if (!decoded || !decoded.userId) {
                throw new Error("Invalid token structure");
              }

              userId = decoded.userId;
              isAuthenticated = true;

              // 기존 연결이 있다면 정리
              if (connectedClients.has(userId)) {
                handleDisconnect(userId);
              }

              // 새 연결 등록
              connectedClients.set(userId, { socket, roomId: null });

              socket.send(
                JSON.stringify({
                  type: "auth:success",
                  data: { userId, message: "Authentication successful" },
                  timestamp: new Date().toISOString(),
                }),
              );
            } catch (error) {
              socket.send(
                JSON.stringify({
                  type: "auth:error",
                  data: { message: "Authentication failed: " + error.message },
                  timestamp: new Date().toISOString(),
                }),
              );
            }
            break;

          case "room:join":
            if (data.roomId) {
              joinRoom(userId, data.roomId);
              socket.send(
                JSON.stringify({
                  type: "room:joined",
                  data: { roomId: data.roomId },
                  timestamp: new Date().toISOString(),
                }),
              );
            }
            break;

          case "room:leave":
            if (data.roomId) {
              leaveRoom(userId, data.roomId);
              socket.send(
                JSON.stringify({
                  type: "room:left",
                  data: { roomId: data.roomId },
                  timestamp: new Date().toISOString(),
                }),
              );
            }
            break;

          case "ping":
            socket.send(
              JSON.stringify({
                type: "pong",
                data: { timestamp: new Date().toISOString() },
                timestamp: new Date().toISOString(),
              }),
            );
            break;

          default:
            socket.send(
              JSON.stringify({
                type: "error",
                data: { message: `Unknown message type: ${data.type}` },
                timestamp: new Date().toISOString(),
              }),
            );
        }
      } catch (error) {
        socket.send(
          JSON.stringify({
            type: "error",
            data: { message: "Invalid message format" },
            timestamp: new Date().toISOString(),
          }),
        );
      }
    });

    socket.on("close", () => {
      if (userId) {
        handleDisconnect(userId);
      }
    });

    socket.on("error", (error) => {
      fastify.log.error(`WebSocket error for user ${userId}:`, error);
      if (userId) {
        handleDisconnect(userId);
      }
    });
  });

  // WebSocket 서버 인스턴스를 fastify 인스턴스에 추가
  const decoratorName = "websocketServer";

  if (!fastify.hasDecorator(decoratorName)) {
    console.log("Registering websocketServer decorator...");

    fastify.decorate(decoratorName, {
      broadcastToRoom,
      broadcast,
      sendToUser,
      joinRoom,
      leaveRoom,
      getConnectedClients: () => connectedClients,
      getRoomClients: () => roomClients,
    });

    console.log(
      "WebSocket decorator registered successfully, broadcast type:",
      typeof fastify.websocketServer.broadcast,
    );
  } else {
    console.log("WebSocket decorator already exists, overriding methods...");
    // decorator가 이미 존재한다면 메서드만 덮어쓰기
    fastify.websocketServer.broadcastToRoom = broadcastToRoom;
    fastify.websocketServer.broadcast = broadcast;
    fastify.websocketServer.sendToUser = sendToUser;
    fastify.websocketServer.joinRoom = joinRoom;
    fastify.websocketServer.leaveRoom = leaveRoom;
    fastify.websocketServer.getConnectedClients = () => connectedClients;
    fastify.websocketServer.getRoomClients = () => roomClients;

    console.log(
      "WebSocket methods overridden, broadcast type:",
      typeof fastify.websocketServer.broadcast,
    );
  }
}

export default fastifyPlugin(websocketPlugin, {
  name: "websocket-plugin",
});
