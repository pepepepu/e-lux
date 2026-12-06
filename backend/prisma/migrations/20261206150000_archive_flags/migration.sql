-- Flag de arquivamento: oculta dos alunos sem apagar do banco.
ALTER TABLE "formations" ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "modules"    ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "courses"    ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "concepts"   ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;

-- Listagens do aluno filtram por publicado + não arquivado
CREATE INDEX "formations_is_published_is_archived_idx" ON "formations"("is_published", "is_archived");
CREATE INDEX "modules_is_published_is_archived_idx" ON "modules"("is_published", "is_archived");
CREATE INDEX "courses_is_published_is_archived_idx" ON "courses"("is_published", "is_archived");
