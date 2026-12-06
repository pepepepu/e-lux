import { House, LockKey } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";
import type { Role } from "../api/auth";
import { FallbackScreen } from "../components/FallbackScreen";
import { LoadingState } from "../components/StateViews";
import { useAuth } from "./useAuth";

type Props = {
  children: ReactNode;
  /** Se informado, só esses papéis entram. Sem isso, basta estar logado. */
  roles?: Role[];
};

// Proteção de UX apenas: quem garante a permissão de verdade é a API.
export function ProtectedRoute({ children, roles }: Props) {
  const { user, loading, sessionEnded } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth">
        <LoadingState label="Abrindo o e-lux…" />
      </div>
    );
  }

  if (!user) {
    // Depois de um logout, não guarda a rota atual: quem entrar em seguida
    // (talvez outra conta, com outro papel) começa do próprio início.
    return <Navigate to="/login" replace state={sessionEnded ? null : { from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <FallbackScreen
        code="403"
        icon={LockKey}
        title="Essa área não é do seu perfil"
        description="Seu perfil não tem acesso a esta página. Se acha que deveria ter, fale com um professor."
        actions={
          <Link to="/" className="btn btn--primary">
            <House size={18} weight="bold" /> Ir para o início
          </Link>
        }
      />
    );
  }

  return children;
}
