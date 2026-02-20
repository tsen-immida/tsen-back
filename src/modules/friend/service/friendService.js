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

  const requester = await prisma.user.findUnique({
    where: { username: friendName },
  });

  if (!requester) throw new Error("request not found");

  const requeststatus = await prisma.friend.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: requester.id,
        receiverId: userId,
      },
    },
  });

  if (requeststatus.status === status) {
    throw new Error(`Status is already set to ${status}`);
  }

  const updateStatus = await prisma.friend.update({
    where: {
      requesterId_receiverId: {
        requesterId: requester.id,
        receiverId: userId,
      },
    },
    data: { status },
    include: {
      requester: {
        select: {
          id: true,
          username: true,
          nickname: true,
        },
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
    throw new Error("Unregistered users");
  }

  if (userId === receiver.id) {
    throw new Error("Cannot request friend to yourself");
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
