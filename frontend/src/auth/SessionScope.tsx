import { Fragment, type ReactNode } from "react";
import { useAuth } from "./useAuth";

export function SessionScope({ children }: { children: ReactNode }) {
  const { sessionKey } = useAuth();
  return <Fragment key={sessionKey}>{children}</Fragment>;
}
