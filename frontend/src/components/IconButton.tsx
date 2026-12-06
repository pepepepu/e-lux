import { forwardRef, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { dur, gsap } from "../lib/motion";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  /** Texto acessível (vira aria-label e tooltip). Obrigatório: o botão só tem ícone. */
  label: string;
  children: ReactNode;
  glass?: boolean;
  size?: "md" | "sm";
  /** Estado ligado/desligado (aria-pressed). */
  active?: boolean;
};

// Botão redondo só com ícone. Micro-interação via GSAP ao pressionar.
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, children, glass = false, size = "md", active, className = "", onPointerDown, onPointerUp, onPointerLeave, ...rest },
  forwardedRef,
) {
  const localRef = useRef<HTMLButtonElement | null>(null);

  const setRef = (node: HTMLButtonElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  const press = (scale: number, ease: string) => {
    if (localRef.current) gsap.to(localRef.current, { scale, duration: dur(0.18), ease, overwrite: "auto" });
  };

  const classes = ["icon-btn", glass && "icon-btn--glass", size === "sm" && "icon-btn--sm", className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      ref={setRef}
      type="button"
      className={classes}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onPointerDown={(event) => {
        press(0.9, "power2.out");
        onPointerDown?.(event);
      }}
      onPointerUp={(event) => {
        press(1, "back.out(3)");
        onPointerUp?.(event);
      }}
      onPointerLeave={(event) => {
        press(1, "power2.out");
        onPointerLeave?.(event);
      }}
      {...rest}
    >
      {children}
    </button>
  );
});
