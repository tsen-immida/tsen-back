import { authController, twoFactorController } from "./index.js";
import {
  signupSchema,
  signinSchema,
  refreshSchema,
  updateProfileSchema,
  getProfileSchema,
  signoutSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  deleteUserSchema,
  newPassword,
} from "./dto/auth.dto.js";
import {
  twoFactorTokenSchema,
  twoFactorVerifySchema,
  twoFactorSetupSchema,
  regenerateBackupCodesSchema,
} from "./dto/twoFactor.dto.js";
import { authenticateToken } from "#shared/middlewares/auth.js";

export default async function authRoutes(fastify, options) {
  // 로그인 관련 라우트들
  // 회원가입: POST /v1/auth/signup
  fastify.post("/signup", { schema: signupSchema }, authController.signup);

  // 로그인: POST /v1/auth/signin
  fastify.post("/signin", { schema: signinSchema }, authController.signin);

  // 로그아웃: POST /v1/auth/signout
  fastify.post("/signout", { schema: signoutSchema, preHandler: authenticateToken }, authController.signout);

  // 토큰 갱신: POST /v1/auth/refresh
  fastify.post("/refresh", { schema: refreshSchema }, authController.refresh);

  // 프로필 조회: GET /v1/auth/profile
  fastify.get("/profile", { schema: getProfileSchema, preHandler: authenticateToken }, authController.getProfile);

  // 프로필 수정: PUT /v1/auth/profile
  fastify.put("/profile", { schema: updateProfileSchema, preHandler: authenticateToken }, authController.updateProfile);

  // 비밀번호 재설정 요청: POST /v1/auth/password-reset/request
  fastify.post("/password-reset/request", { schema: requestPasswordResetSchema }, authController.requestPasswordReset);

  // 비밀번호 재설정: POST /v1/auth/password-reset/confirm
  fastify.post("/password-reset/confirm", { schema: resetPasswordSchema }, authController.resetPassword);

  fastify.post("/new-password", { schema: newPassword, preHandler: authenticateToken }, authController.newPassword);

  // 회원탈퇴: DELETE /v1/auth/profile
  fastify.delete("/profile", { schema: deleteUserSchema, preHandler: authenticateToken }, authController.deleteUser);

  // 2FA 라우트들
  // 2FA 설정 시작 (QR 코드 생성): POST /v1/auth/2fa/setup
  fastify.post(
    "/2fa/setup",
    { schema: twoFactorSetupSchema, preHandler: authenticateToken },
    twoFactorController.setupTwoFactor,
  );

  // 2FA 활성화 (토큰 검증): POST /v1/auth/2fa/enable
  fastify.post(
    "/2fa/enable",
    { schema: twoFactorTokenSchema, preHandler: authenticateToken },
    twoFactorController.enableTwoFactor,
  );

  // 2FA 비활성화: POST /v1/auth/2fa/disable
  fastify.post(
    "/2fa/disable",
    { schema: twoFactorTokenSchema, preHandler: authenticateToken },
    twoFactorController.disableTwoFactor,
  );

  // 2FA 토큰 검증 (로그인 시): POST /v1/auth/2fa/verify
  fastify.post("/2fa/verify", { schema: twoFactorVerifySchema }, twoFactorController.verifyTwoFactor);

  // 백업 코드 재생성: POST /v1/auth/2fa/backup-codes
  fastify.post(
    "/2fa/backup-codes",
    { schema: regenerateBackupCodesSchema, preHandler: authenticateToken },
    twoFactorController.regenerateBackupCodes,
  );
}
