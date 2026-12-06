import { z } from "zod";
import { markdownText, multilineText, plainText } from "../../lib/sanitize";
import { slugify } from "./admin.shared";

// ---------------------------------------------------------------------
// Validação + sanitização de tudo que o professor envia.
// ---------------------------------------------------------------------

export const idParams = z.object({ id: z.uuid("ID inválido") });

const uniqueIds = (ids: string[]) => new Set(ids).size === ids.length;

/** Limite de categorias por tipo (o front usa os mesmos números). */
export const MAX_CATEGORIES = { formations: 3, modules: 5, courses: 3 } as const;

const categoryIdsUpTo = (max: number) =>
  z
    .array(z.uuid("Categoria inválida"))
    .max(max, `Escolha no máximo ${max} categorias`)
    .refine(uniqueIds, "Categoria repetida");

const title = plainText({ min: 2, max: 140, label: "Título" });
const description = multilineText({ max: 2000, label: "Descrição" })
  .nullable()
  .transform((value) => (value ? value : null));
const slug = z
  .string()
  .transform(slugify)
  .pipe(z.string().max(160, "Slug muito longo"));

// Formação, Módulo e Curso têm os mesmos campos editáveis (muda só o limite de categorias)
export const containerCreateSchemaFor = (maxCategories: number) =>
  z.object({
    title,
    slug: slug.optional(),
    description: description.optional(),
    categoryIds: categoryIdsUpTo(maxCategories).optional(),
    isPublished: z.boolean().optional(),
  });

// Sem defaults no update: campo ausente = não mexer
export const containerUpdateSchemaFor = (maxCategories: number) =>
  z.object({
    title: title.optional(),
    slug: slug.optional(),
    description: description.optional(),
    categoryIds: categoryIdsUpTo(maxCategories).optional(),
    isPublished: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  });

export const containerCreateSchema = containerCreateSchemaFor(MAX_CATEGORIES.formations);
export const containerUpdateSchema = containerUpdateSchemaFor(MAX_CATEGORIES.formations);
export const moduleCreateSchema = containerCreateSchemaFor(MAX_CATEGORIES.modules);
export const moduleUpdateSchema = containerUpdateSchemaFor(MAX_CATEGORIES.modules);

/** Lista ordenada de IDs (define vínculos + ordem de uma vez). */
export const orderedIdsSchema = z.object({
  ids: z.array(z.uuid("ID inválido")).max(500).refine(uniqueIds, "Item repetido na lista"),
});

export const lessonCreateSchema = z.object({
  courseId: z.uuid("Curso inválido"),
  title,
  contentMd: markdownText(),
});

export const lessonUpdateSchema = z.object({
  title: title.optional(),
  contentMd: markdownText().optional(),
  isArchived: z.boolean().optional(),
});

/** Nome de um ícone Phosphor (ex.: "Browser", "PaintBrush"). null = ícone padrão. */
const categoryIcon = z
  .string()
  .trim()
  .regex(/^[A-Z][A-Za-z0-9]{1,39}$/, "Ícone inválido")
  .nullable();

/** Chave de cor da paleta do front (ex.: "azul", "rosa"). null = cor padrão. */
const categoryColor = z
  .string()
  .trim()
  .regex(/^[a-z][a-z-]{1,23}$/, "Cor inválida")
  .nullable();

export const categoryCreateSchema = z.object({
  name: plainText({ min: 2, max: 40, label: "Nome" }),
  icon: categoryIcon.optional(),
  color: categoryColor.optional(),
});

export const categoryUpdateSchema = z.object({
  name: plainText({ min: 2, max: 40, label: "Nome" }).optional(),
  icon: categoryIcon.optional(),
  color: categoryColor.optional(),
});

export type ContainerCreate = z.infer<typeof containerCreateSchema>;
export type ContainerUpdate = z.infer<typeof containerUpdateSchema>;
