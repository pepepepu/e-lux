import { catalogApi } from "../api/catalog";
import { invalidateQueries } from "../lib/queryCache";
import { useQuery } from "./useQuery";

export function useCatalog() {
  return useQuery("catalog", () => catalogApi.get());
}

export function invalidateCatalog() {
  invalidateQueries("catalog");
}
