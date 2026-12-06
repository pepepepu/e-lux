import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

export type Placement = { up: boolean; right: boolean };

/**
 * Base dos menus flutuantes (dropdown, seletor de ícone, de cor):
 * - decide se abre para cima/para a esquerda conforme o espaço na tela;
 * - fecha ao clicar fora.
 */
export function usePopover(open: boolean, close: () => void, size: { width: number; height: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [placement, setPlacement] = useState<Placement>({ up: false, right: false });
  const closeRef = useRef(close);
  closeRef.current = close;

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setPlacement({
      up: below < size.height + 16 && rect.top > below,
      right: rect.left + size.width > window.innerWidth - 12,
    });
  }, [open, size.height, size.width]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeRef.current();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return { rootRef, triggerRef, placement };
}

/**
 * Navegação por teclado numa lista/grade de opções (role="option"):
 * setas, Home/End, Esc fecha (devolvendo o foco), Tab fecha.
 * `columns` = 1 para listas verticais.
 */
export function handleOptionKeys(
  event: KeyboardEvent<HTMLElement>,
  container: HTMLElement | null,
  columns: number,
  onClose: (focusTrigger: boolean) => void,
) {
  const options = Array.from(
    container?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? [],
  );
  const index = options.indexOf(document.activeElement as HTMLElement);
  const move: Record<string, number> = { ArrowDown: columns, ArrowUp: -columns };
  if (columns > 1) Object.assign(move, { ArrowRight: 1, ArrowLeft: -1 });

  const delta = move[event.key];
  if (delta !== undefined) {
    event.preventDefault();
    const start = index < 0 ? (delta > 0 ? -delta : options.length) : index;
    const next = Math.min(options.length - 1, Math.max(0, start + delta));
    options[next]?.focus();
  } else if (event.key === "Home") {
    event.preventDefault();
    options[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    options[options.length - 1]?.focus();
  } else if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    onClose(true);
  } else if (event.key === "Tab") {
    onClose(false);
  }
}

/** Ao abrir: foca a opção selecionada (ou a primeira) sem pular a página. */
export function focusSelected(container: HTMLElement | null) {
  const target =
    container?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]') ??
    container?.querySelector<HTMLElement>('[role="option"]');
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "nearest" });
}
