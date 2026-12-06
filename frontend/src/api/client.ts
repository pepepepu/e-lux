// Cliente HTTP único. Todas as chamadas à API passam por aqui,
// então o token JWT, o tratamento de erro e a invalidação do cache ficam num lugar só.

import { notifyMutation } from "../lib/queryCache";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3333").replace(/\/+$/, "");

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
  console.error("[e-lux] VITE_API_URL não foi definida no build: a API vai apontar para localhost.");
}
export const TOKEN_KEY = "auth_token";

/** Disparado quando a API recusa um token que existia (expirou ou foi revogado). */
export const UNAUTHORIZED_EVENT = "elux:unauthorized";

export const tokenStorage = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* sem persistência */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignora */
    }
  },
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly issues?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Erro de validação com lista de campos (mostrado no formulário, não só em toast). */
export const isValidationError = (error: unknown): error is ApiError =>
  error instanceof ApiError && (error.issues?.length ?? 0) > 0;

/**
 * O recurso da URL não existe: 404 da API ou um ID malformado na rota
 * (ex.: /learn/courses/abc → 400 com problema no campo "id").
 */
export const isNotFoundError = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  (error.status === 404 || (error.status === 400 && (error.issues ?? []).some((issue) => issue.path === "id")));

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const result = await request<T>(path, init);
  // Escrita bem-sucedida: as telas com dados afetados recarregam
  if ((init.method ?? "GET").toUpperCase() !== "GET") notifyMutation(path);
  return result;
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const token = tokenStorage.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    // Token existia e foi recusado → sessão expirou: o AuthContext faz o logout.
    // (Erro 401 de login com senha errada não dispara, pois não há token.)
    if (response.status === 401 && token) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(body?.message ?? `Erro ${response.status}`, response.status, body?.error, body?.issues);
  }

  return body as T;
}
