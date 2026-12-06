// Cache de requisições compartilhado entre telas.
//
// Cada consulta tem uma chave ("admin:list:courses", "learn:course:<id>"…).
// Abrir uma tela já visitada mostra os dados na hora, sem nova requisição.
// Só busca de novo quando:
//   1. os dados mudaram por uma ação feita aqui (qualquer POST/PATCH/PUT/DELETE
//      bem-sucedido invalida as áreas afetadas — ver `notifyMutation`);
//   2. a entrada passou de STALE_MS (muda por ações de outras pessoas/abas);
//   3. a tela pede explicitamente (`reload`).
// Telas abertas no momento da invalidação recarregam em segundo plano,
// mantendo os dados antigos na tela até os novos chegarem (sem piscar).

const STALE_MS = 10 * 60_000;

type Listener = () => void;

type Entry = {
  data: unknown;
  hasData: boolean;
  error: unknown;
  updatedAt: number;
  /** Incrementa a cada invalidação: respostas de gerações antigas são descartadas. */
  gen: number;
  stale: boolean;
  promise: Promise<unknown> | null;
  promiseGen: number;
  loader: (() => Promise<unknown>) | null;
  listeners: Set<Listener>;
};

const entries = new Map<string, Entry>();
// Muda a cada login/logout: nada da sessão anterior volta para o cache.
let session = 0;

export function getEntry(key: string): Entry {
  let entry = entries.get(key);
  if (!entry) {
    entry = {
      data: undefined,
      hasData: false,
      error: null,
      updatedAt: 0,
      gen: 0,
      stale: false,
      promise: null,
      promiseGen: -1,
      loader: null,
      listeners: new Set(),
    };
    entries.set(key, entry);
  }
  return entry;
}

const notify = (entry: Entry) => entry.listeners.forEach((listener) => listener());

export const needsFetch = (entry: Entry) =>
  !entry.promise && (!entry.hasData || entry.stale || Date.now() - entry.updatedAt > STALE_MS);

/**
 * Busca a chave. Sem `force`, reaproveita dados válidos; com `force`, ignora o
 * cache mas ainda junta-se a uma busca já em andamento desta mesma geração.
 */
export function fetchQuery<T>(key: string, loader: () => Promise<T>, force = false): Promise<T> {
  const entry = getEntry(key);
  entry.loader = loader;
  if (entry.promise && entry.promiseGen === entry.gen) return entry.promise as Promise<T>;
  if (!force && entry.hasData && !needsFetch(entry)) return Promise.resolve(entry.data as T);

  const gen = entry.gen;
  const startedIn = session;
  const isCurrent = () => entries.get(key) === entry && entry.gen === gen && session === startedIn;

  entry.error = null;
  const promise: Promise<T> = loader().then(
    (data) => {
      if (isCurrent()) {
        entry.data = data;
        entry.hasData = true;
        entry.stale = false;
        entry.updatedAt = Date.now();
      }
      return data;
    },
    (error: unknown) => {
      if (isCurrent()) entry.error = error;
      throw error;
    },
  );
  entry.promise = promise;
  entry.promiseGen = gen;
  const settle = () => {
    if (entry.promise === promise) entry.promise = null;
    notify(entry);
  };
  promise.then(settle, settle);
  notify(entry);
  return promise;
}

/** Atualiza os dados de uma chave localmente (ex.: resposta de um PATCH). */
export function setQueryData<T>(key: string, data: T) {
  const entry = getEntry(key);
  entry.data = data;
  entry.hasData = true;
  entry.stale = false;
  entry.error = null;
  entry.updatedAt = Date.now();
  notify(entry);
}

/**
 * Marca como desatualizadas as chaves que começam com algum dos prefixos.
 * Telas abertas recarregam já; as demais buscam de novo quando forem abertas.
 */
export function invalidateQueries(...prefixes: string[]) {
  for (const [key, entry] of entries) {
    if (!prefixes.some((prefix) => key.startsWith(prefix))) continue;
    entry.gen += 1;
    entry.stale = true;
    entry.promise = null;
    if (entry.listeners.size === 0) {
      entries.delete(key);
    } else if (entry.loader) {
      fetchQuery(key, entry.loader).catch(() => {});
    }
  }
}

/** Esvazia tudo (login, logout, troca de conta). */
export function clearQueries() {
  session += 1;
  entries.clear();
}

/**
 * Chamado pelo cliente HTTP após toda escrita bem-sucedida: invalida as áreas
 * cujos dados podem ter mudado.
 */
export function notifyMutation(path: string) {
  if (path.startsWith("/auth")) return; // login/cadastro: o AuthContext limpa tudo
  if (path.startsWith("/admin") || path.startsWith("/users")) {
    // Conteúdo mudou: painel, catálogo e telas do aluno
    invalidateQueries("admin:", "catalog", "learn:");
    return;
  }
  if (path.startsWith("/learn/enrollments")) {
    // Matrícula muda o acesso a tudo, inclusive às aulas
    invalidateQueries("learn:", "catalog");
    return;
  }
  if (path.startsWith("/learn")) {
    // Progresso: a aula aberta já é atualizada localmente (evita baixar o conteúdo de novo)
    invalidateQueries("learn:dashboard", "learn:formation", "learn:module", "learn:course", "catalog");
  }
}
