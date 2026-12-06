import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { authApi, type LoginInput, type RegisterInput, type User } from "../api/auth";
import { TOKEN_KEY, UNAUTHORIZED_EVENT, tokenStorage } from "../api/client";
import { clearQueries } from "../lib/queryCache";
import { useToast } from "../toast/ToastContext";

export type LogoutReason = "user" | "expired" | "other-tab";

type AuthContextValue = {
  user: User | null;
  /** true enquanto valida um token salvo (evita "piscar" a tela de login) */
  loading: boolean;
  /**
   * Muda a cada login/logout. O app inteiro (abaixo do AuthProvider) é
   * remontado com essa chave → nenhum estado de uma sessão vaza para a outra.
   */
  sessionKey: number;
  /**
   * true depois de um logout explícito/expiração: a proteção de rota NÃO
   * guarda "voltar para" (a próxima conta não deve herdar a tela da anterior).
   */
  sessionEnded: boolean;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: (reason?: LogoutReason) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => tokenStorage.get() !== null);
  const [sessionKey, setSessionKey] = useState(0);
  const [sessionEnded, setSessionEnded] = useState(false);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  /** Limpa TUDO que pertence à sessão. */
  const resetSession = useCallback(() => {
    tokenStorage.clear();
    clearQueries(); // cache de requisições da sessão
    toast.clear(); // toasts da sessão anterior
    setSessionEnded(true);
    setUser(null);
    setSessionKey((k) => k + 1); // remonta o app: modo foco, Pomodoro, exportação, telas…
  }, [toast]);

  const logout = useCallback(
    (reason: LogoutReason = "user") => {
      const hadUser = userRef.current !== null;
      resetSession();
      navigate("/login", { replace: true }); // sem "voltar para onde estava" com outra conta
      if (!hadUser) return;
      if (reason === "user") toast.info("Você saiu da conta", { description: "Até a próxima sessão de estudo." });
      if (reason === "expired") toast.error("Sua sessão expirou", { description: "Entre novamente para continuar." });
      if (reason === "other-tab") toast.info("Sessão encerrada em outra aba");
    },
    [resetSession, navigate, toast],
  );

  // Ao abrir o app com um token salvo, confirma com a API quem é o usuário.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  // Token recusado pela API no meio do uso → sessão expirada
  useEffect(() => {
    const onUnauthorized = () => {
      if (userRef.current) logout("expired");
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [logout]);

  // Logout/login em outra aba do mesmo navegador
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== TOKEN_KEY) return;
      if (event.newValue === null && userRef.current) {
        logout("other-tab");
      } else if (event.newValue && event.newValue !== event.oldValue) {
        // Outra conta entrou em outra aba: troca a sessão aqui também
        setSessionKey((k) => k + 1);
        clearQueries();
        authApi
          .me()
          .then(({ user }) => setUser(user))
          .catch(() => logout("expired"));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [logout]);

  const startSession = useCallback((token: string, nextUser: User) => {
    clearQueries();
    tokenStorage.set(token);
    setSessionEnded(false);
    setSessionKey((k) => k + 1);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const { token, user } = await authApi.login(input);
      startSession(token, user);
      return user;
    },
    [startSession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { token, user } = await authApi.register(input);
      startSession(token, user);
      return user;
    },
    [startSession],
  );

  const value = useMemo(
    () => ({ user, loading, sessionKey, sessionEnded, login, register, logout }),
    [user, loading, sessionKey, sessionEnded, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
