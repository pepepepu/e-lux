import "dotenv/config";
import { defineConfig } from "prisma/config";

// O CLI do Prisma (migrate, studio, seed) usa a conexão DIRETA (unpooled) do Neon.
// Em runtime, o servidor usa a conexão POOLED via @prisma/adapter-neon (src/lib/prisma.ts).
//
// Usamos process.env (e não o helper env()) de propósito: env() lança erro se a
// variável não existir, o que quebraria o `prisma generate` do postinstall antes
// de o .env ser criado. O generate não precisa de banco; migrate/studio/seed vão
// falhar com erro de conexão claro se a URL estiver vazia.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
});
