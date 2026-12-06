import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ForbiddenError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { getUserById, toPublicUser } from "../auth/auth.service";

const roleSchema = z.object({ role: z.enum(["STUDENT", "TEACHER"]) });
const idParams = z.object({ id: z.uuid("ID inválido") });

// Prefixo: /users — somente TEACHER.
// É assim que novos professores são criados: a pessoa se cadastra como aluno
// e um professor existente promove a conta.
//   GET   /users             → lista usuários
//   PATCH /users/:id/role    → { role: "STUDENT" | "TEACHER" }
export async function usersRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.requireRole("TEACHER"));

  app.get("/", async () => {
    const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });
    return { users: users.map(toPublicUser) };
  });

  app.patch("/:id/role", async (request) => {
    const { id } = idParams.parse(request.params);
    const { role } = roleSchema.parse(request.body);

    // Impede que um professor tire o próprio acesso ao painel (e o sistema
    // acabe sem nenhum professor).
    if (id === request.user.sub && role !== "TEACHER") {
      throw new ForbiddenError("Você não pode remover o seu próprio perfil de professor");
    }

    await getUserById(id); // 404 se não existir
    const user = await prisma.user.update({ where: { id }, data: { role } });
    return { user: toPublicUser(user) };
  });
}
