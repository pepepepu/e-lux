import { useCallback, useEffect, useReducer, useRef } from "react";
import { fetchQuery, getEntry, needsFetch, setQueryData } from "../lib/queryCache";

/**
 * Dados de uma tela com cache (ver lib/queryCache).
 * - Trocar de `key` mostra na hora o que já estiver em cache para a nova chave
 *   (ou `data: null` + `loading`), nunca os dados da chave anterior.
 * - `key: null` desliga a consulta.
 * - `onFetched` roda após cada busca bem-sucedida (ex.: invalidar outra área).
 */
export function useQuery<T>(
  key: string | null,
  loader: () => Promise<T>,
  options: { onFetched?: (data: T) => void } = {},
) {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const load = useCallback(
    (force: boolean) => {
      if (!key) return Promise.resolve(null);
      return fetchQuery(key, () => loaderRef.current(), force)
        .then((data) => {
          optionsRef.current.onFetched?.(data);
          return data;
        })
        .catch(() => null);
    },
    [key],
  );

  useEffect(() => {
    if (!key) return;
    const entry = getEntry(key);
    entry.listeners.add(rerender);
    entry.loader = () => loaderRef.current();
    if (needsFetch(entry)) void load(false);
    else rerender(); // a entrada pode ter mudado entre a renderização e o efeito
    return () => {
      entry.listeners.delete(rerender);
    };
  }, [key, load]);

  const entry = key ? getEntry(key) : null;
  const data = entry?.hasData ? (entry.data as T) : null;
  const loading = entry ? entry.promise !== null || (!entry.hasData && entry.error === null) : false;

  const setData = useCallback(
    (value: T | null) => {
      if (key && value !== null) setQueryData(key, value);
    },
    [key],
  );

  const reload = useCallback(() => load(true) as Promise<T | null>, [load]);

  return { data, setData, loading, error: entry?.error ?? null, reload };
}
