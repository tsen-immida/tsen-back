import * as authService from "#modules/auth/service/authService.js";
import { sendServiceResponse } from "#shared/index.js";

// 회원가입
export const signup = async (request, reply) => {
  const userData = request.body;
  const result = await authService.signup(userData, request.server.prisma);
  return sendServiceResponse(reply, result, 201);
};

// 로그인
export const signin = async (request, reply) => {
  const { email, password } = request.body;
  const result = await authService.signin(email, password, request.server.prisma);

  // 2FA가 필요한 경우
  if (result.requiresTwoFactor) {
    reply.header("content-type", "application/json");
    return reply.code(result.statusCode || 401).send(result);
  }

  // 일반 로그인 성공
  return sendServiceResponse(reply, result, 200);
};

// 로그아웃
export const signout = async (request, reply) => {
  // JWT는 stateless이므로 서버에서 별도 처리 없이 클라이언트에서 토큰 삭제하도록 응답
  return sendServiceResponse(reply, { data: null, message: "Successfully logged out" }, 200);
};

// 토큰 갱신
export const refresh = async (request, reply) => {
  const { refreshToken } = request.body;
  const result = await authService.refreshToken(refreshToken, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};

// 프로필 조회
export const getProfile = async (request, reply) => {
  const userId = request.user.userId;
  const result = await authService.getUserProfile(userId, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};

// 프로필 수정
export const updateProfile = async (request, reply) => {
  const userId = request.user.userId;
  const updateData = request.body;
  const result = await authService.updateUserProfile(userId, updateData, request.server.prisma);
  return sendServiceResponse(reply, result, 200);
};
