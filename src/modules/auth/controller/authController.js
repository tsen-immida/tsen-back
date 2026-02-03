import * as authService from "../service/authService.js";

// 회원가입
export const signup = async (request, reply) => {
  const userData = request.body;
  const result = await authService.signup(userData, request.server.prisma);
  return reply.code(201).send(result);
};

// 로그인
export const signin = async (request, reply) => {
  const { email, password } = request.body;
  const result = await authService.signin(email, password, request.server.prisma);
  return reply.code(200).send(result);
};

// 로그아웃
export const signout = async (request, reply) => {
  // JWT는 stateless이므로 서버에서 별도 처리 없이 클라이언트에서 토큰 삭제하도록 응답
  return reply.code(200).send({
    success: true,
    message: "Successfully logged out",
  });
};

// 토큰 갱신
export const refresh = async (request, reply) => {
  const { refreshToken } = request.body;
  const result = await authService.refreshToken(refreshToken, request.server.prisma);
  return reply.code(200).send(result);
};

// 프로필 조회
export const getProfile = async (request, reply) => {
  const userId = request.user.userId;
  const result = await authService.getUserProfile(userId, request.server.prisma);
  return reply.code(200).send(result);
};

// 프로필 수정
export const updateProfile = async (request, reply) => {
  const userId = request.user.userId;
  const updateData = request.body;
  const result = await authService.updateUserProfile(userId, updateData, request.server.prisma);
  return reply.code(200).send(result);
};
