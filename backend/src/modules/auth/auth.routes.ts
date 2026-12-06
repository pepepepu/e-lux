import type { FastifyInstance } from "fastify";
import type { User } from "../../generated/prisma/client";
import { UnauthorizedError } from "../../lib/errors";
import { loginSchema, registerSchema } from "./auth.schemas";
import { getUserById, login, register, toPublicUser } from "./auth.service";

// Prefixo: /auth
//   POST /auth/register  → 201 { token, user }
//   POST /auth/login     → 200 { token, user }
//   GET  /auth/me        → 200 { user }   (exige token)
export async function authRoutes(app: FastifyInstance) {
  const issueToken = (user: User) => app.jwt.sign({ sub: user.id, role: user.role });

  app.post("/register", async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const user = await register(input);
    return reply.status(201).send({ token: issueToken(user), user: toPublicUser(user) });
  });

  app.post("/login", async (request) => {
    const input = loginSchema.parse(request.body);
    const user = await login(input);
    return { token: issueToken(user), user: toPublicUser(user) };
  });

  // Lê o usuário do banco (não só do token): se o papel mudou ou a conta
  // foi removida, o front descobre aqui.
  app.get("/me", { preHandler: app.authenticate }, async (request) => {
    try {
      const user = await getUserById(request.user.sub);
      return { user: toPublicUser(user) };
    } catch {
      throw new UnauthorizedError("Sessão inválida, entre novamente");
    }
  });
}
