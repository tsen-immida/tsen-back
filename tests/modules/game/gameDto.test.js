// 게임 DTO 스키마 테스트
import { describe, it, expect } from "@jest/globals";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import {
  createGameRoomRequestSchema,
  gameRoomListRequestSchema,
  gameRoomDetailRequestSchema,
  joinGameRoomRequestSchema,
  leaveGameRoomRequestSchema,
  toggleReadyRequestSchema,
} from "../../../src/modules/game/dto/game.request.dto.js";

import {
  createGameRoomResponseSchema,
  gameRoomListResponseSchema,
  gameRoomDetailResponseSchema,
  joinGameRoomResponseSchema,
  leaveGameRoomResponseSchema,
  toggleReadyResponseSchema,
} from "../../../src/modules/game/dto/game.response.dto.js";

describe("Game DTO Schemas", () => {
  let ajv;

  beforeEach(() => {
    ajv = new Ajv({ allErrors: true });
    addFormats(ajv);
  });

  describe("Request Schemas", () => {
    describe("createGameRoomRequestSchema", () => {
      it("유효한 공개 룸 생성 데이터를 통과시켜야 함", () => {
        const validate = ajv.compile(createGameRoomRequestSchema.body);
        const validData = {
          maxUser: 4,
          isPublic: true,
        };

        const valid = validate(validData);
        expect(valid).toBe(true);
      });

      it("유효한 비공개 룸 생성 데이터를 통과시켜야 함", () => {
        const validate = ajv.compile(createGameRoomRequestSchema.body);
        const validData = {
          maxUser: 2,
          isPublic: false,
          password: "secret123",
        };

        const valid = validate(validData);
        expect(valid).toBe(true);
      });

      it("필수 필드 누락 시 검증 실패해야 함", () => {
        const validate = ajv.compile(createGameRoomRequestSchema.body);
        const invalidData = {
          maxUser: 4,
          // isPublic 누락
        };

        const valid = validate(invalidData);
        expect(valid).toBe(false);
        expect(validate.errors).toContainEqual(
          expect.objectContaining({
            instancePath: "",
            schemaPath: "#/required",
            keyword: "required",
          }),
        );
      });

      it("maxUser 범위 초과 시 검증 실패해야 함", () => {
        const validate = ajv.compile(createGameRoomRequestSchema.body);
        const invalidData = {
          maxUser: 1, // 최소값 미만
          isPublic: true,
        };

        const valid = validate(invalidData);
        expect(valid).toBe(false);

        const invalidData2 = {
          maxUser: 20, // 최대값 초과
          isPublic: true,
        };

        const valid2 = validate(invalidData2);
        expect(valid2).toBe(false);
      });

      it("password 길이 제한 검증해야 함", () => {
        const validate = ajv.compile(createGameRoomRequestSchema.body);
        const invalidData = {
          maxUser: 4,
          isPublic: false,
          password: "123", // 너무 짧음
        };

        const valid = validate(invalidData);
        expect(valid).toBe(false);
      });
    });

    describe("gameRoomListRequestSchema", () => {
      it("기본 쿼리 파라미터를 통과시켜야 함", () => {
        const validate = ajv.compile(gameRoomListRequestSchema.querystring);
        const validData = {};

        const valid = validate(validData);
        expect(valid).toBe(true);
      });

      it("유효한 페이지네이션 파라미터를 통과시켜야 함", () => {
        const validate = ajv.compile(gameRoomListRequestSchema.querystring);
        const validData = {
          page: 2,
          limit: 20,
          isPublic: false,
        };

        const valid = validate(validData);
        expect(valid).toBe(true);
      });

      it("잘못된 페이지네이션 값 시 검증 실패해야 함", () => {
        const validate = ajv.compile(gameRoomListRequestSchema.querystring);
        const invalidData = {
          page: 0, // 최소값 미만
          limit: 150, // 최대값 초과
        };

        const valid = validate(invalidData);
        expect(valid).toBe(false);
      });
    });

    describe("gameRoomDetailRequestSchema", () => {
      it("유효한 roomId를 통과시켜야 함", () => {
        const validate = ajv.compile(gameRoomDetailRequestSchema.params);
        const validData = {
          roomId: 123,
        };

        const valid = validate(validData);
        expect(valid).toBe(true);
      });

      it("잘못된 roomId 시 검증 실패해야 함", () => {
        const validate = ajv.compile(gameRoomDetailRequestSchema.params);
        const invalidData = {
          roomId: 0, // 최소값 미만
        };

        const valid = validate(invalidData);
        expect(valid).toBe(false);
      });
    });
  });

  describe("Response Schemas", () => {
    describe("createGameRoomResponseSchema", () => {
      it("유효한 룸 생성 응답을 통과시켜야 함", () => {
        const validate = ajv.compile(createGameRoomResponseSchema[200]);
        const validResponse = {
          success: true,
          data: {
            room: {
              id: 1,
              hostId: 100,
              maxUser: 4,
              isPublic: true,
              isClosed: false,
              createdAt: "2026-02-03T10:00:00.000Z",
            },
          },
        };

        const valid = validate(validResponse);
        if (!valid) {
          console.log("Validation errors:", validate.errors);
        }
        expect(valid).toBe(true);
      });
    });

    describe("gameRoomListResponseSchema", () => {
      it("유효한 룸 목록 응답을 통과시켜야 함", () => {
        const validate = ajv.compile(gameRoomListResponseSchema[200]);
        const validResponse = {
          success: true,
          data: {
            rooms: [
              {
                id: 1,
                hostId: 100,
                maxUser: 4,
                isPublic: true,
                isClosed: false,
                playerCount: 2,
                host: {
                  nickname: "Host User",
                  username: "hostuser",
                },
                createdAt: "2026-02-03T10:00:00.000Z",
              },
            ],
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              totalPages: 1,
            },
          },
        };

        const valid = validate(validResponse);
        if (!valid) {
          console.log("Validation errors:", validate.errors);
        }
        expect(valid).toBe(true);
      });
    });

    describe("gameRoomDetailResponseSchema", () => {
      it("유효한 룸 상세 응답을 통과시켜야 함", () => {
        const validate = ajv.compile(gameRoomDetailResponseSchema[200]);
        const validResponse = {
          success: true,
          data: {
            room: {
              id: 1,
              hostId: 100,
              maxUser: 4,
              isPublic: true,
              isClosed: false,
              playerCount: 2,
              host: {
                nickname: "Host User",
                username: "hostuser",
              },
              players: [
                {
                  userId: 100,
                  isReady: false,
                  joinedAt: "2026-02-03T10:00:00.000Z",
                  user: {
                    nickname: "Host User",
                    username: "hostuser",
                  },
                },
                {
                  userId: 101,
                  isReady: true,
                  joinedAt: "2026-02-03T10:05:00.000Z",
                  user: {
                    nickname: "Player Two",
                    username: "player2",
                  },
                },
              ],
              createdAt: "2026-02-03T10:00:00.000Z",
              updatedAt: "2026-02-03T10:05:00.000Z",
            },
          },
        };

        const valid = validate(validResponse);
        if (!valid) {
          console.log("Validation errors:", validate.errors);
        }
        expect(valid).toBe(true);
      });
    });

    describe("toggleReadyResponseSchema", () => {
      it("유효한 준비 상태 토글 응답을 통과시켜야 함", () => {
        const validate = ajv.compile(toggleReadyResponseSchema[200]);
        const validResponse = {
          success: true,
          data: {
            isReady: true,
          },
        };

        const valid = validate(validResponse);
        if (!valid) {
          console.log("Validation errors:", validate.errors);
        }
        expect(valid).toBe(true);
      });
    });
  });

  describe("Schema Integration", () => {
    it("모든 request 스키마가 올바르게 정의되어야 함", () => {
      const requestSchemas = [
        createGameRoomRequestSchema,
        gameRoomListRequestSchema,
        gameRoomDetailRequestSchema,
        joinGameRoomRequestSchema,
        leaveGameRoomRequestSchema,
        toggleReadyRequestSchema,
      ];

      requestSchemas.forEach(schema => {
        expect(schema).toBeDefined();
        expect(typeof schema).toBe("object");
      });
    });

    it("모든 response 스키마가 올바르게 정의되어야 함", () => {
      const responseSchemas = [
        createGameRoomResponseSchema,
        gameRoomListResponseSchema,
        gameRoomDetailResponseSchema,
        joinGameRoomResponseSchema,
        leaveGameRoomResponseSchema,
        toggleReadyResponseSchema,
      ];

      responseSchemas.forEach(schema => {
        expect(schema).toBeDefined();
        expect(typeof schema).toBe("object");
        expect(schema[200]).toBeDefined();
      });
    });
  });
});
