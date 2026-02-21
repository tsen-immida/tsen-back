import { friendController } from "./index.js";
import {
  recvfriendSchema,
  requestFriendSchema,
  sendFriendSchema,
  updateFriendStatusSchema,
  acceptedFriendListSchema,
} from "./dto/friend.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function friendRoutes(fastify, options) {
  // 받은 친구 요청
  fastify.get(
    "/recvfriendlist",
    { schema: recvfriendSchema, preHandler: authenticateToken },
    friendController.recvfriendlist,
  );

  //   보낸 친구 요청
  fastify.get(
    "/sendfriendlist",
    { schema: sendFriendSchema, preHandler: authenticateToken },
    friendController.sendfriendlist,
  );

  //   친구 상태 변경
  fastify.post(
    "/updatestatus",
    { schema: updateFriendStatusSchema, preHandler: authenticateToken },
    friendController.updateFriendStatus,
  );

  //   친구 요청
  fastify.post(
    "/requestfriend",
    { schema: requestFriendSchema, preHandler: authenticateToken },
    friendController.requestFriend,
  );

  //   친구 목록
  fastify.get(
    "/acceptedfriendlist",
    { schema: acceptedFriendListSchema, preHandler: authenticateToken },
    friendController.acceptedFriendlist,
  );
}
