import type { FastifyInstance } from "fastify";
import { prisma } from "../../lib/prisma";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/", async () => ({ service: "e-lux-api", status: "ok", health: "/health", database: "/health/db" }));

  app.get("/health", async () => ({ status: "ok", service: "e-lux-api", time: new Date().toISOString() }));

  app.get("/health/db", async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: "ok", database: "connected" };
    } catch (error) {
      app.log.error(error);
      return reply.status(503).send({ status: "error", database: "unreachable" });
    }
  });
}
