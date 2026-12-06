-- Ícone escolhido pelo professor para a categoria (nome de um ícone Phosphor)
ALTER TABLE "categories" ADD COLUMN "icon" TEXT;

-- Ordem das categorias em cada item: a primeira escolhida define o ícone principal
ALTER TABLE "formation_categories" ADD COLUMN "order_index" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "module_categories" ADD COLUMN "order_index" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "course_categories" ADD COLUMN "order_index" INTEGER NOT NULL DEFAULT 0;
