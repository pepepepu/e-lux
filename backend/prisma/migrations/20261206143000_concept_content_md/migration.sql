-- Renomeia a coluna de conteúdo dos conceitos para content_md.
-- RENAME preserva os dados (o Prisma geraria DROP + ADD e apagaria o conteúdo).
ALTER TABLE "concepts" RENAME COLUMN "content" TO "content_md";
