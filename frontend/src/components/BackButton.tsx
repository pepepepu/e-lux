import { ArrowLeft } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";

type Props = {
  fallback?: string;
  to?: string;
  label?: string;
  children?: ReactNode;
};

export function BackButton({ fallback = "/", to, label = "Voltar", children }: Props) {
  const navigate = useNavigate();

  const goBack = () => {
    if (to) {
      navigate(to);
      return;
    }
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <div className="page-topbar no-print">
      <button type="button" className="back-button" onClick={goBack}>
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        {label}
      </button>
      {children}
    </div>
  );
}
