/**
 * 그레이스풀 셧다운 핸들러 설정
 */

/**
 * 그레이스풀 셧다운 핸들러 설정
 * @param {FastifyInstance} app - Fastify 인스턴스
 */
export function setupGracefulShutdown(app) {
  // SIGINT 핸들러 (Ctrl+C)
  // process.on("SIGINT", async () => {
  //   app.log.info("Received SIGINT, shutting down gracefully...");
  //   try {
  //     await app.close();
  //     process.exit(0);
  //   } catch (err) {
  //     app.log.error("Error during shutdown:", err);
  //     process.exit(1);
  //   }
  // });

  // SIGTERM 핸들러
  process.on("SIGTERM", async () => {
    app.log.info("Received SIGTERM, shutting down gracefully...");
    try {
      await app.close();
      process.exit(0);
    } catch (err) {
      app.log.error("Error during shutdown:", err);
      process.exit(1);
    }
  });
}
