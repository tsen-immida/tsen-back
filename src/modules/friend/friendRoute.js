import { friendController } from "./index.js";
import { recvfriendSchema, updateFriendStatusSchema } from "./dto/friend.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function friendRoutes(fastify, options) {
  fastify.get(
    "/recvfriendlist",
    { schema: recvfriendSchema, preHandler: authenticateToken },
    friendController.recvfriendlist,
  );

  fastify.post("/updatestatus", { schema: updateFriendStatusSchema }, friendController.updateFriendStatus);
}
