import type { Catalog, CatalogCourse, CatalogFormation, CatalogModule, CategoryRef } from "../api/catalog";
import { normalizeForSearch } from "./sanitize";

type Searchable = { title: string; description: string | null; categories: CategoryRef[] };

export type SearchResults = {
  query: string;
  formations: CatalogFormation[];
  modules: CatalogModule[];
  courses: CatalogCourse[];
  /** Categorias cujo nome/slug bateu com a busca (ex.: "uiux" → UI/UX). */
  matchedCategories: CategoryRef[];
  total: number;
};

/**
 * Busca global "inteligente":
 * - Ignora maiúsculas, acentos, espaços, barras e pontuação ("UIUX" = "UI/UX" = "ui ux").
 * - Procura no título, na descrição e nas categorias de cada item.
 * - Também aceita termos separados em qualquer ordem: "react hooks" acha
 *   "Hooks no React" (cada palavra precisa aparecer em algum lugar).
 */
export function searchCatalog(catalog: Catalog, rawQuery: string): SearchResults {
  const query = rawQuery.trim();
  const whole = normalizeForSearch(query);
  const tokens = query
    .split(/[\s/\\|,;+]+/)
    .map(normalizeForSearch)
    .filter((t) => t.length > 0);

  const empty: SearchResults = {
    query,
    formations: [],
    modules: [],
    courses: [],
    matchedCategories: [],
    total: 0,
  };
  if (!whole) return empty;

  const haystack = (item: Searchable) =>
    [
      item.title,
      item.description ?? "",
      ...item.categories.flatMap((c) => [c.name, c.slug]),
    ].map(normalizeForSearch);

  const matches = (item: Searchable) => {
    const fields = haystack(item);
    if (fields.some((f) => f.includes(whole))) return true;
    if (tokens.length > 1) return tokens.every((t) => fields.some((f) => f.includes(t)));
    return false;
  };

  // Itens cujo TÍTULO bate vêm antes dos que bateram só pela categoria/descrição
  const rank = <T extends Searchable>(items: T[]) =>
    items
      .filter(matches)
      .sort((a, b) => {
        const aTitle = normalizeForSearch(a.title).includes(whole) ? 0 : 1;
        const bTitle = normalizeForSearch(b.title).includes(whole) ? 0 : 1;
        return aTitle - bTitle || a.title.localeCompare(b.title, "pt-BR");
      });

  const formations = rank(catalog.formations);
  const modules = rank(catalog.modules);
  const courses = rank(catalog.courses);
  const matchedCategories = catalog.categories.filter((c) =>
    [c.name, c.slug].some((v) => normalizeForSearch(v).includes(whole)),
  );

  return {
    query,
    formations,
    modules,
    courses,
    matchedCategories,
    total: formations.length + modules.length + courses.length,
  };
}

export type CategoryGroup<T> = { category: CategoryRef | null; items: T[] };

/** Agrupa itens por categoria. Itens com várias categorias aparecem em cada uma. */
export function groupByCategory<T extends { categories: CategoryRef[] }>(
  items: T[],
  categories: CategoryRef[],
): CategoryGroup<T>[] {
  const groups: CategoryGroup<T>[] = categories
    .map((category) => ({
      category,
      items: items.filter((item) => item.categories.some((c) => c.slug === category.slug)),
    }))
    .filter((group) => group.items.length > 0);

  const uncategorized = items.filter((item) => item.categories.length === 0);
  if (uncategorized.length > 0) groups.push({ category: null, items: uncategorized });

  return groups;
}
