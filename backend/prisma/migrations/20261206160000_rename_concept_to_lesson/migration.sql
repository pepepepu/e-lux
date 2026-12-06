-- Nomenclatura oficial: "Conceito" passa a se chamar "Aula" (lesson).
-- Só RENAME: nenhum dado é apagado ou recriado.

-- Tabelas
ALTER TABLE "concepts" RENAME TO "lessons";
ALTER TABLE "concept_progress" RENAME TO "lesson_progress";
ALTER TABLE "concept_views" RENAME TO "lesson_views";

-- Colunas
ALTER TABLE "lesson_progress" RENAME COLUMN "concept_id" TO "lesson_id";
ALTER TABLE "lesson_views" RENAME COLUMN "concept_id" TO "lesson_id";

-- Chaves primárias
ALTER TABLE "lessons" RENAME CONSTRAINT "concepts_pkey" TO "lessons_pkey";
ALTER TABLE "lesson_progress" RENAME CONSTRAINT "concept_progress_pkey" TO "lesson_progress_pkey";
ALTER TABLE "lesson_views" RENAME CONSTRAINT "concept_views_pkey" TO "lesson_views_pkey";

-- Chaves estrangeiras
ALTER TABLE "lessons" RENAME CONSTRAINT "concepts_course_id_fkey" TO "lessons_course_id_fkey";
ALTER TABLE "lesson_progress" RENAME CONSTRAINT "concept_progress_user_id_fkey" TO "lesson_progress_user_id_fkey";
ALTER TABLE "lesson_progress" RENAME CONSTRAINT "concept_progress_concept_id_fkey" TO "lesson_progress_lesson_id_fkey";
ALTER TABLE "lesson_views" RENAME CONSTRAINT "concept_views_user_id_fkey" TO "lesson_views_user_id_fkey";
ALTER TABLE "lesson_views" RENAME CONSTRAINT "concept_views_concept_id_fkey" TO "lesson_views_lesson_id_fkey";

-- Índices
ALTER INDEX "concepts_course_id_idx" RENAME TO "lessons_course_id_idx";
ALTER INDEX "concepts_course_id_order_index_key" RENAME TO "lessons_course_id_order_index_key";
ALTER INDEX "concepts_course_id_slug_key" RENAME TO "lessons_course_id_slug_key";
ALTER INDEX "concept_progress_user_id_completed_at_idx" RENAME TO "lesson_progress_user_id_completed_at_idx";
ALTER INDEX "concept_views_user_id_last_viewed_at_idx" RENAME TO "lesson_views_user_id_last_viewed_at_idx";
