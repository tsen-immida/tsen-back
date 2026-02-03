import { authController } from "../modules/auth/index.js";
import { signupSchema, signinSchema, refreshSchema, updateProfileSchema } from "../modules/auth/dto/auth.dto.js";
import { authenticateToken } from "../middlewares/auth.js";

export default async function authRoutes(fastify, options) {
  // 회원가입: POST /v1/auth/signup
  fastify.post("/signup", { schema: signupSchema }, authController.signup);

  // 로그인: POST /v1/auth/signin
  fastify.post("/signin", { schema: signinSchema }, authController.signin);

  // 로그아웃: POST /v1/auth/signout
  fastify.post("/signout", { preHandler: authenticateToken }, authController.signout);

  // 토큰 갱신: POST /v1/auth/refresh
  fastify.post("/refresh", { schema: refreshSchema }, authController.refresh);

  // 프로필 조회: GET /v1/auth/profile
  fastify.get("/profile", { preHandler: authenticateToken }, authController.getProfile);

  // 프로필 수정: PUT /v1/auth/profile
  fastify.put("/profile", { schema: updateProfileSchema, preHandler: authenticateToken }, authController.updateProfile);
}
