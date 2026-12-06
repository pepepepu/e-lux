import type { FastifyInstance } from "fastify";
import { prisma } from "../../lib/prisma";

// GET /health      → servidor no ar
// GET /health/db   → servidor + conexão com o Neon funcionando
export async function healthRoutes(app: FastifyInstance) {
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
