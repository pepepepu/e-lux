import { catalogApi } from "../api/catalog";
import { invalidateQueries } from "../lib/queryCache";
import { useQuery } from "./useQuery";

/** Catálogo (Formações, Módulos, Cursos e Busca usam os mesmos dados), com cache. */
export function useCatalog() {
  return useQuery("catalog", () => catalogApi.get());
}

/** Marca o catálogo como desatualizado (as escritas na API já fazem isso sozinhas). */
export function invalidateCatalog() {
  invalidateQueries("catalog");
}
