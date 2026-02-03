// 테스트 환경 설정
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { config } from "dotenv";
import { existsSync } from "fs";

// 현재 파일의 디렉토리 정보
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 테스트용 환경 변수 로드 (우선순위: .env.test.local > .env.test)
const testLocalEnvPath = join(__dirname, "../.env.test.local");
const testEnvPath = join(__dirname, "../.env.test");

if (existsSync(testLocalEnvPath)) {
  config({ path: testLocalEnvPath });
  console.log("Loaded test environment from .env.test.local");
} else if (existsSync(testEnvPath)) {
  config({ path: testEnvPath });
  console.log("Loaded test environment from .env.test");
} else {
  console.warn("No test environment file found. Please create .env.test.local or .env.test");
}

// 환경 변수가 제대로 로드되었는지 확인
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined. Please check your test environment file.");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined. Please check your test environment file.");
}

// 테스트 타임아웃 설정
global.setTimeout = global.setTimeout || setTimeout;
