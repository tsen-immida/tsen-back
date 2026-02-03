// JWT 서비스 클래스
export class JWTService {
  constructor(secret) {
    this.secret = secret;
  }

  // Fastify JWT 인스턴스를 주입받아 사용
  setFastifyJWT(fastifyJWT) {
    this.fastifyJWT = fastifyJWT;
  }

  sign(payload, options = {}) {
    if (!this.fastifyJWT) {
      throw new Error("Fastify JWT not initialized");
    }
    return this.fastifyJWT.sign(payload, options);
  }

  verify(token) {
    if (!this.fastifyJWT) {
      throw new Error("Fastify JWT not initialized");
    }
    return this.fastifyJWT.verify(token);
  }
}

// 싱글톤 인스턴스
export const jwtService = new JWTService(process.env.JWT_SECRET || "your-secret-key-change-this-in-production");
