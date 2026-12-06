import { AppError, ConflictError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
  currentSlug?: string,
): Promise<string> {
  const root = slugify(base) || "item";
  if (root === currentSlug) return root;
  let candidate = root;
  for (let n = 2; await exists(candidate); n += 1) {
    if (candidate === currentSlug) return candidate;
    candidate = `${root}-${n}`;
  }
  return candidate;
}

export async function assertCategoriesExist(ids: string[] | undefined) {
  if (!ids || ids.length === 0) return;
  const found = await prisma.category.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new AppError("Alguma categoria não existe mais", 400, "INVALID_CATEGORY");
}

export async function assertAllExist(count: number, expected: number, label: string) {
  if (count !== expected) throw new AppError(`Algum ${label} da lista não existe`, 400, "INVALID_REFERENCE");
}

type CategoryLink = { category: { id: string; slug: string; name: string; icon: string | null } };

export const categoryInclude = {
  categories: {
    include: { category: { select: { id: true, slug: true, name: true, icon: true, color: true } } },
    orderBy: { orderIndex: "asc" as const },
  },
};

export const categoryLinks = (ids: string[] | undefined) =>
  (ids ?? []).map((categoryId, orderIndex) => ({ categoryId, orderIndex }));

export const flattenCategories = (links: CategoryLink[]) => links.map((l) => l.category);

export function assertCanPublishCourse(activeLessons: number) {
  if (activeLessons === 0) {
    throw new ConflictError("Adicione pelo menos uma aula (não arquivada) antes de publicar o curso");
  }
}
