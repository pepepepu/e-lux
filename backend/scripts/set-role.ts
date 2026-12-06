import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

// Define o papel de um usuário já cadastrado.
// Uso: npm run user:role -- email@exemplo.com TEACHER
//      npm run user:role -- email@exemplo.com STUDENT

const [emailArg, roleArg] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const role = roleArg?.trim().toUpperCase();

if (!email || (role !== "TEACHER" && role !== "STUDENT")) {
  console.error("Uso: npm run user:role -- <email> <TEACHER|STUDENT>");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("Defina DATABASE_URL_UNPOOLED no .env");

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

try {
  const user = await prisma.user.update({ where: { email }, data: { role } });
  console.log(`✅ ${user.name} <${user.email}> agora é ${user.role}.`);
  console.log("   Saia e entre de novo no app para o token refletir o novo papel.");
} catch {
  console.error(`❌ Nenhum usuário com o e-mail ${email}.`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
