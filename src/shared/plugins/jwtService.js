import fp from "fastify-plugin";
import { jwtService } from "../services/jwtService.js";

async function jwtServicePlugin(fastify) {
  // Fastify JWT 인스턴스를 JWT 서비스에 주입
  jwtService.setFastifyJWT(fastify.jwt);

  // Fastify 인스턴스에 jwtService 등록 (필요시 직접 접근 가능)
  fastify.decorate("jwtService", jwtService);
}

export default fp(jwtServicePlugin, {
  name: "jwt-service",
  dependencies: ["@fastify/jwt"], // JWT 플러그인이 먼저 등록되어야 함
});
