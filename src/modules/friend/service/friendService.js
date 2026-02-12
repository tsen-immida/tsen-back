export const recvUservfriendlist = async (userId, prismaClient) => {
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

export const updateFriendStatus = async (userId, userData, prismaClient) => {
  const prisma = prismaClient;
  const { friendId, status } = userData;

  const friend = await prisma.friend.findUnique({
    where: { id: friendId },
  });

  if (!friend) throw new Error("request not found");

  if (friend.receiverId !== userId) {
    throw new Error("Not authorized to update this request");
  }

  const updateStatus = await prisma.user.update({
    where: { id: friendId },
    data: {
      status,
    },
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
