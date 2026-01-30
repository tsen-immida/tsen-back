import { PrismaClient } from "@prisma/client";
import fp from "fastify-plugin";
import {
  performHealthCheck,
  performDetailedHealthCheck,
} from "../shared/database/health.js";

const prisma = new PrismaClient({
  log: ["query", "info", "warn", "error"],
});

async function dbPlugin(fastify, options) {
  // Register Prisma client as a decorator
  fastify.decorate("prisma", prisma);

  // Add hook to close Prisma connection when Fastify closes
  fastify.addHook("onClose", async (fastify) => {
    await fastify.prisma.$disconnect();
  });

  // Simplified health check decorator
  fastify.decorate("dbHealthCheck", async (detailed = false) => {
    return detailed
      ? await performDetailedHealthCheck(prisma)
      : await performHealthCheck(prisma);
  });
}

// Export plugin wrapped with fastify-plugin to make it global
export default fp(dbPlugin);
