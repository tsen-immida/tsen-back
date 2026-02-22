import fastifyPlugin from "fastify-plugin";
import jwt from "jsonwebtoken";

async function socketIoPlugin(fastify, opts) {
  const io = fastify.io;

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
    socket.on("auth:authenticate", async data => {
      try {
        let token = data.token;
        if (!token) return;
        if (token.startsWith("Bearer ")) token = token.substring(7);

        const jwtSecret = process.env.JWT_SECRET || "your-secret-key-change-this-in-production";
        const decoded = jwt.verify(token, jwtSecret);
        const userId = decoded.userId || decoded.id;

        if (userId) {
          socket.join(`user:${userId}`); // 개인 룸 입장
          socket.emit("auth:success", { userId });
        }
      } catch (err) {
        socket.emit("auth:error", { message: "Unauthorized" });
      }
    });

    socket.on("room:join", data => {
      if (data.roomId) {
        socket.join(data.roomId.toString());
      }
    });

    socket.on("room:leave", data => {
      if (data.roomId) {
        socket.leave(data.roomId.toString());
      }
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
