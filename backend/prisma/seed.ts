import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import argon2 from "argon2";
import { PrismaClient } from "../src/generated/prisma/client";

// Seed mínimo e idempotente: só categorias (+ professor opcional).
// Nenhum conteúdo fictício: formações, módulos, cursos e aulas são
// criados pelo professor no painel (importando os .md reais).

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("Defina DATABASE_URL_UNPOOLED no .env");

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const CATEGORIES = [
  { name: "Design", slug: "design" },
  { name: "UI/UX", slug: "ui-ux" },
  { name: "Front-end", slug: "front-end" },
  { name: "Back-end", slug: "back-end" },
  { name: "API", slug: "api" },
  { name: "Banco de Dados", slug: "banco-de-dados" },
  { name: "DevOps", slug: "devops" },
  { name: "Fundamentos", slug: "fundamentos" },
  { name: "Testes", slug: "testes" },
  { name: "Mobile", slug: "mobile" },
  { name: "Arquitetura", slug: "arquitetura" },
  { name: "Git", slug: "git" },
];

async function main() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: category.slug }, update: {}, create: category });
  }
  console.log(`✅ ${CATEGORIES.length} categorias garantidas.`);

  // Professor inicial: só se SEED_TEACHER_EMAIL e SEED_TEACHER_PASSWORD estiverem no .env.
  // Para promover uma conta que já existe, use: npm run user:role -- email@x.com TEACHER
  const email = process.env.SEED_TEACHER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_TEACHER_PASSWORD;
  if (email && password) {
    await prisma.user.upsert({
      where: { email },
      update: { role: "TEACHER" },
      create: {
        name: process.env.SEED_TEACHER_NAME?.trim() || "Professor",
        email,
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        role: "TEACHER",
      },
    });
    console.log(`✅ Professor garantido: ${email}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
