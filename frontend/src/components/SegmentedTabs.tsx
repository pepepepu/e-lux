import { useLayoutEffect, useRef } from "react";
import { dur, gsap } from "../lib/motion";

export type SegmentOption<T extends string> = { value: T; label: string; count?: number };

/**
 * Seletor segmentado com colunas de largura igual e um indicador que
 * desliza (GSAP) até a opção ativa. Mostra contador opcional por opção.
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const firstRun = useRef(true);
  const valueRef = useRef(value);
  valueRef.current = value;

  const place = (animate: boolean) => {
    const root = rootRef.current;
    const indicator = indicatorRef.current;
    if (!root || !indicator) return;
    const active = root.querySelector<HTMLElement>(`[data-value="${CSS.escape(valueRef.current)}"]`);
    if (!active) return;
    const target = { x: active.offsetLeft, width: active.offsetWidth };
    if (animate) {
      gsap.to(indicator, { ...target, duration: dur(0.4), ease: "power3.out", overwrite: true });
    } else {
      gsap.set(indicator, { ...target, overwrite: true });
    }
  };

  // Desliza o indicador até a opção ativa (sem animar na primeira pintura)
  useLayoutEffect(() => {
    place(!firstRun.current);
    firstRun.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  // Acompanha redimensionamentos. O ResizeObserver dispara uma vez assim que
  // começa a observar; ignorar essa chamada evita cortar a animação em curso.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let initial = true;
    const observer = new ResizeObserver(() => {
      if (initial) {
        initial = false;
        return;
      }
      place(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      className="segmented-tabs"
      role="tablist"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span ref={indicatorRef} className="segmented-tabs__indicator" aria-hidden="true" />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          data-value={option.value}
          aria-selected={option.value === value}
          className="segmented-tabs__item"
          onClick={() => onChange(option.value)}
        >
          <span className="segmented-tabs__label">{option.label}</span>
          {option.count !== undefined && <span className="segmented-tabs__count">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
