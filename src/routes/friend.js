import { friendController } from "../modules/friend/index.js";
import {
  recvfriendSchema,
  updateFriendStatusSchema,
} from "../modules/friend/dto/friend.dto.js";
import { authenticateToken } from "../middlewares/auth.js";

export default async function friendRoutes(fastify, options) {
  fastify.get(
    "/recvfriendlist",
    { schema: recvfriendSchema, preHandler: authenticateToken },
    friendController.recvfriendlist,
  );

  fastify.post(
    "/updatestatus",
    { schema: updateFriendStatusSchema },
    friendController.updateFriendStatus,
  );
}
