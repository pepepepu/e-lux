import type { User } from "../../generated/prisma/client";
import { ConflictError, NotFoundError, UnauthorizedError } from "../../lib/errors";
import { hashPassword, verifyPassword } from "../../lib/hash";
import { prisma } from "../../lib/prisma";
import type { LoginInput, RegisterInput } from "./auth.schemas";

/** Formato público do usuário: nunca expõe o passwordHash. */
export type PublicUser = Pick<User, "id" | "name" | "email" | "role" | "createdAt">;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// Hash "fantasma": quando o e-mail não existe, ainda rodamos um verify para que
// o tempo de resposta seja parecido com o de uma senha errada. Assim o login
// não revela quais e-mails estão cadastrados.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("senha-ficticia-para-equalizar-tempo"));

const INVALID_CREDENTIALS = "E-mail ou senha incorretos";

/** Cadastro público: todo usuário nasce como STUDENT. */
export async function register(input: RegisterInput): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError("Este e-mail já está cadastrado");

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: "STUDENT",
    },
  });
}

export async function login(input: LoginInput): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user) {
    await verifyPassword(await getDummyHash(), input.password);
    throw new UnauthorizedError(INVALID_CREDENTIALS);
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) throw new UnauthorizedError(INVALID_CREDENTIALS);

  return user;
}

export async function getUserById(id: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new NotFoundError("Usuário");
  return user;
}
