import { defineConfig } from "tsup";

// Empacota o servidor (incluindo o Prisma Client gerado em src/generated)
// em dist/server.js. Dependências de node_modules ficam externas.
export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  outDir: "dist",
  clean: true,
  sourcemap: true,
});
