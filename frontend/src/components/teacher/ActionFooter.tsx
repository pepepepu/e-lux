import type { Icon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useShell } from "../../layout/AppShell";
import { gsap } from "../../lib/motion";

export type FooterAction = {
  id: string;
  label: string;
  icon: Icon;
  onAction: () => void;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  /** Ação que exige segurar o botão por N ms (ex.: excluir = 5000). */
  holdMs?: number;
};

/**
 * Footer fixo (sem fundo) com botões-ícone de vidro alinhados à direita.
 * Cada botão expande mostrando o texto ao passar o mouse ou focar.
 */
export function ActionFooter({ actions }: { actions: FooterAction[] }) {
  const { footerSlot } = useShell();
  const bar = (
    <div className="action-footer__bar" role="toolbar" aria-label="Ações">
      {actions.map((action) =>
        action.holdMs ? <HoldButton key={action.id} {...action} holdMs={action.holdMs} /> : <ActionButton key={action.id} {...action} />,
      )}
    </div>
  );
  // Renderiza no rodapé fixo do painel de conteúdo (fora da área que rola)
  return footerSlot ? createPortal(bar, footerSlot) : <div className="action-footer no-print">{bar}</div>;
}

/** Texto que revela ao lado do ícone (anima até a largura exata do texto). */
function Reveal({ children }: { children: string }) {
  return (
    <span className="action-btn__reveal">
      <span className="action-btn__label">{children}</span>
    </span>
  );
}

function ActionButton({ label, icon: IconComponent, onAction, tone = "default", disabled }: FooterAction) {
  return (
    <button
      type="button"
      className="action-btn"
      data-tone={tone}
      onClick={onAction}
      disabled={disabled}
      aria-label={label}
    >
      <IconComponent size={20} weight={tone === "default" ? "regular" : "bold"} aria-hidden="true" />
      <Reveal>{label}</Reveal>
    </button>
  );
}

/**
 * Botão de "segurar para confirmar": precisa ficar pressionado durante
 * `holdMs` (mouse, toque ou Espaço/Enter). Soltar antes cancela.
 */
function HoldButton({ label, icon: IconComponent, onAction, tone = "danger", disabled, holdMs }: FooterAction & { holdMs: number }) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const [holding, setHolding] = useState(false);
  const [remaining, setRemaining] = useState(Math.ceil(holdMs / 1000));

  const stop = () => {
    tween.current?.kill();
    tween.current = null;
    setHolding(false);
    setRemaining(Math.ceil(holdMs / 1000));
    if (fillRef.current) gsap.to(fillRef.current, { scaleX: 0, duration: 0.25, ease: "power2.out" });
  };

  const start = () => {
    if (disabled || tween.current) return;
    setHolding(true);
    const progress = { value: 0 };
    tween.current = gsap.to(progress, {
      value: 1,
      duration: holdMs / 1000, // tempo funcional: não encurta com "reduzir movimento"
      ease: "none",
      onUpdate: () => {
        if (fillRef.current) gsap.set(fillRef.current, { scaleX: progress.value });
        setRemaining(Math.max(1, Math.ceil(((1 - progress.value) * holdMs) / 1000)));
      },
      onComplete: () => {
        tween.current = null;
        setHolding(false);
        onAction();
      },
    });
  };

  useEffect(() => () => void tween.current?.kill(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      start();
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") stop();
  };

  const seconds = Math.ceil(holdMs / 1000);
  return (
    <button
      type="button"
      className="action-btn action-btn--hold"
      data-tone={tone}
      data-holding={holding || undefined}
      disabled={disabled}
      aria-label={`${label}: segure por ${seconds} segundos`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span ref={fillRef} className="action-btn__fill" aria-hidden="true" />
      <IconComponent size={20} weight="bold" aria-hidden="true" />
      <Reveal>{holding ? `Segure… ${remaining}s` : `${label} (segure ${seconds}s)`}</Reveal>
    </button>
  );
}

/** Toggle (switch) acessível. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className="toggle-row" data-disabled={disabled || undefined}>
      <span className="toggle-row__text">
        <strong>{label}</strong>
        {description && <span className="muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className="toggle"
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle__thumb" />
      </button>
    </label>
  );
}
