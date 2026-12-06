import { ArrowLeft, ArrowClockwise, House, type Icon } from "@phosphor-icons/react";
import { useRef, type ReactNode } from "react";
import { LogoMark } from "../layout/Logo";
import { dur, gsap, useGSAP } from "../lib/motion";
import { LevelShape } from "./LevelShape";

type Props = {
  /** Texto grande no topo: "404", "403"… (opcional) */
  code?: string;
  title: string;
  description: ReactNode;
  icon: Icon;
  /** Botões. Sem isso: "Voltar" + "Ir para o início". */
  actions?: ReactNode;
  /** Detalhe técnico recolhido (só aparece se informado). */
  details?: string;
  /** Dentro do painel de conteúdo (sem logo, ocupa só o painel) em vez de tela cheia. */
  inline?: boolean;
};

/**
 * Tela de fallback em tela cheia (página não encontrada, erro inesperado,
 * acesso negado). Usa a linguagem geométrica do app — curso ○, módulo ▢,
 * formação ⬡ — flutuando devagar, sem depender do layout com sidebar
 * (funciona mesmo quando o resto do app quebrou).
 */
export function FallbackScreen({ code, title, description, icon, actions, details, inline }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const shapes = gsap.utils.toArray<HTMLElement>(".fallback__shape");
      gsap.from(".fallback__content > *", {
        autoAlpha: 0,
        y: 12,
        duration: dur(0.5),
        stagger: 0.06,
        ease: "power3.out",
      });
      if (dur(1) === 0) return;
      shapes.forEach((shape, i) => {
        gsap.to(shape, {
          y: i % 2 ? 10 : -10,
          rotate: i === 1 ? 8 : -6,
          duration: 3.2 + i * 0.6,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
      });
    },
    { scope: rootRef },
  );

  const IconComponent = icon;

  return (
    <div ref={rootRef} className={`fallback${inline ? " fallback--inline" : ""}`} role={inline ? undefined : "main"}>
      {!inline && (
        <a href="#/" className="auth__logo fallback__logo">
          <LogoMark />
          e-lux
        </a>
      )}

      <div className="fallback__content">
        <div className="fallback__art" aria-hidden="true">
          <span className="fallback__shape fallback__shape--a">
            <LevelShape level="course" icon={IconComponent} size={56} />
          </span>
          <span className="fallback__shape fallback__shape--b">
            <LevelShape level="formation" icon={IconComponent} size={84} />
          </span>
          <span className="fallback__shape fallback__shape--c">
            <LevelShape level="module" icon={IconComponent} size={56} />
          </span>
        </div>

        {code && <p className="fallback__code">{code}</p>}
        <h1 className="fallback__title">{title}</h1>
        <p className="fallback__desc">{description}</p>

        <div className="fallback__actions">
          {actions ?? (
            <>
              <button type="button" className="btn" onClick={() => window.history.back()}>
                <ArrowLeft size={18} /> Voltar
              </button>
              <a href="#/" className="btn btn--primary">
                <House size={18} weight="bold" /> Ir para o início
              </a>
            </>
          )}
        </div>

        {details && (
          <details className="fallback__details">
            <summary>Detalhes técnicos</summary>
            <pre>{details}</pre>
          </details>
        )}
      </div>
    </div>
  );
}

/** Botão "Recarregar" para as telas de erro. */
export function ReloadButton({ label = "Recarregar a página" }: { label?: string }) {
  return (
    <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
      <ArrowClockwise size={18} weight="bold" /> {label}
    </button>
  );
}
