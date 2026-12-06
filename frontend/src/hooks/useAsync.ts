import { useCallback, useEffect, useRef, useState } from "react";

/** Carrega dados assíncronos com estado de loading/erro e recarga manual. */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const requestId = useRef(0);

  const reload = useCallback(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    return loaderRef
      .current()
      .then((result) => {
        if (id === requestId.current) setData(result);
        return result;
      })
      .catch((err: unknown) => {
        if (id === requestId.current) setError(err);
        return null;
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, loading, error, reload };
}
