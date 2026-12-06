import { Fragment, type ReactNode } from "react";
import { useAuth } from "./useAuth";

/**
 * Tudo dentro deste escopo é recriado do zero a cada login/logout
 * (a `key` muda). Garante que modo foco, Pomodoro, conteúdo exportável,
 * formulários e dados carregados de uma conta nunca aparecem na outra.
 */
export function SessionScope({ children }: { children: ReactNode }) {
  const { sessionKey } = useAuth();
  return <Fragment key={sessionKey}>{children}</Fragment>;
}
