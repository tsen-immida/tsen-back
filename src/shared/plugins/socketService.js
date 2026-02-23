import fastifyPlugin from "fastify-plugin";
import jwt from "jsonwebtoken";

async function socketIoPlugin(fastify, opts) {
  const io = fastify.io;
  const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

  io.use((socket, next) => {
    let token = socket.handshake.auth?.token || socket.handshake.headers?.authorization;

    if (token?.startsWith("Bearer ")) token = token.substring(7);

    if (!token) return next(new Error("Authentication error: No token provided"));

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.userId || decoded.id; // 소켓 객체에 유저 ID 바인딩
      next();
    } catch (err) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  // 특정 룸 브로드캐스트
  const broadcastToRoom = (roomId, eventType, data) => {
    io.to(roomId.toString()).emit(eventType, {
      ...data,
      timestamp: new Date().toISOString(),
    });
  };

  // 전체 브로드캐스트
  const broadcast = (eventType, data) => {
    io.emit(eventType, {
      ...data,
      timestamp: new Date().toISOString(),
    });
  };

  // 특정 유저에게 1:1 전송
  const sendToUser = (userId, eventType, data) => {
    io.to(`user:${userId}`).emit(eventType, {
      ...data,
      timestamp: new Date().toISOString(),
    });
  };

  io.on("connection", socket => {
    // 개인 룸 자동 입장
    socket.join(`user:${socket.userId}`);

    // 클라이언트에 연결 성공 알림 (초기 데이터 동기화 시점 제공)
    socket.emit("auth:success", { userId: socket.userId });

    // 방 입장 로직 개선
    socket.on("room:join", async data => {
      if (!data.roomId) return;
      const roomIdStr = data.roomId.toString();

      socket.join(roomIdStr);

      // 방 입장 후 즉시 해당 유저에게만 최신 방 상태 전송 (동적 갱신 핵심)
      try {
        const roomInfo = await fastify.prisma.gameRoom.findUnique({
          where: { id: Number(data.roomId) },
          include: {
            host: { select: { nickname: true, username: true } },
            players: {
              include: {
                user: { select: { id: true, nickname: true, username: true } },
              },
              orderBy: { joinedAt: "asc" },
            },
          },
        });
        socket.emit("room:joined", { room: roomInfo });
      } catch (err) {
        console.error("Initial room data fetch failed:", err);
      }
    });

    socket.on("room:leave", data => {
      if (data.roomId) socket.leave(data.roomId.toString());
    });

    socket.on("disconnect", () => {
      console.log(`User ${socket.userId} disconnected`);
      // Player 레코드는 삭제하지 않음 - 자리를 유지하여 재입장 허용
      // 명시적으로 "나가기" 버튼(leave API)을 눌러야만 Player가 삭제됨
    });
  });

  fastify.decorate("socketService", {
    broadcastToRoom,
    broadcast,
    sendToUser,
    io,
  });
}

export default fastifyPlugin(socketIoPlugin, {
  name: "socket-service-plugin",
  dependencies: ["fastify-socket.io"],
});
