import { NotFoundError, ValidationError, ConflictError } from "#shared/errors/index.js";

export const recvUserfriendlist = async (userId, prismaClient) => {
  const prisma = prismaClient;
  const list = await prisma.user.findFirst({
    where: { id: userId },
    select: {
      receivedFriendRequests: {
        include: {
          requester: {
            select: {
              id: true,
              username: true,
              nickname: true,
            },
          },
        },
      },
    },
  });

  return {
    success: true,
    data: list.receivedFriendRequests,
  };
};

export const sendUserfriendlist = async (userId, prismaClient) => {
  const prisma = prismaClient;
  const list = await prisma.user.findFirst({
    where: { id: userId },
    select: {
      sentFriendRequests: {
        include: {
          receiver: {
            select: {
              id: true,
              username: true,
              nickname: true,
            },
          },
        },
      },
    },
  });

  return {
    success: true,
    data: list.sentFriendRequests,
  };
};

export const updateFriendStatus = async (userId, userData, prismaClient) => {
  const prisma = prismaClient;
  const { friendName, status } = userData;

  const targetUser = await prisma.user.findUnique({
    where: { username: friendName },
  });

  if (!targetUser) throw new NotFoundError("User not found");

  // 친구 관계는 양방향으로 존재할 수 있으므로 두 방향 모두 검색
  const record =
    (await prisma.friend.findUnique({
      where: { requesterId_receiverId: { requesterId: targetUser.id, receiverId: userId } },
    })) ??
    (await prisma.friend.findUnique({
      where: { requesterId_receiverId: { requesterId: userId, receiverId: targetUser.id } },
    }));

  if (!record) throw new NotFoundError("Friendship not found");

  if (record.status === status) {
    throw new ConflictError(`Status is already set to ${status}`);
  }

  const whereClause =
    record.requesterId === targetUser.id
      ? { requesterId_receiverId: { requesterId: targetUser.id, receiverId: userId } }
      : { requesterId_receiverId: { requesterId: userId, receiverId: targetUser.id } };

  const updateStatus = await prisma.friend.update({
    where: whereClause,
    data: { status },
    include: {
      requester: {
        select: { id: true, username: true, nickname: true },
      },
      receiver: {
        select: { id: true, username: true, nickname: true },
      },
    },
  });

  return {
    success: true,
    data: updateStatus,
  };
};

export const requestFriend = async (userId, userData, prismaClient) => {
  const prisma = prismaClient;
  const { receiverName } = userData;

  const receiver = await prisma.user.findUnique({
    where: { username: receiverName },
  });

  if (!receiver) {
    throw new NotFoundError("Unregistered users");
  }

  if (userId === receiver.id) {
    throw new ValidationError("Cannot request friend to yourself");
  }

  const requestfriend = await prisma.friend.create({
    data: {
      requesterId: userId,
      receiverId: receiver.id,
      status: "PENDING",
    },
  });

  return {
    success: true,
    data: requestfriend,
  };
};

export const acceptedFriendlist = async (userId, prismaClient) => {
  const prisma = prismaClient;
  const list = await prisma.user.findFirst({
    where: { id: userId },
    select: {
      receivedFriendRequests: {
        where: { status: "ACCEPTED" },
        include: {
          requester: {
            select: {
              id: true,
              username: true,
              nickname: true,
            },
          },
        },
      },
      sentFriendRequests: {
        where: { status: "ACCEPTED" },
        include: {
          receiver: {
            select: {
              id: true,
              username: true,
              nickname: true,
            },
          },
        },
      },
    },
  });

  return {
    success: true,
    data: {
      recv: list.receivedFriendRequests,
      send: list.sentFriendRequests,
    },
  };
};
