import type { Icon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { categoryStyle, type CategoryInput } from "./categories";

/**
 * Linguagem geométrica da hierarquia (mesmo ícone, forma diferente):
 *   Curso     → círculo
 *   Módulo    → quadrado de cantos arredondados
 *   Formação  → hexágono de cantos suavizados (SVG)
 */
export type Level = "course" | "module" | "formation";

export const LEVEL_LABEL: Record<Level, string> = {
  course: "Curso",
  module: "Módulo",
  formation: "Formação",
};

type Props = {
  level: Level;
  icon: Icon;
  size?: number;
  /** Usa as cores da categoria (slug ou a categoria com a cor escolhida). Sem isso, a cor da marca. */
  category?: CategoryInput;
  label?: string;
};

export function LevelShape({ level, icon: IconComponent, size = 44, category, label }: Props) {
  const colors = category ? categoryStyle(category) : null;
  const style = {
    "--size": `${size}px`,
    ...(colors ? { "--shape-fg": colors.color, "--shape-bg": colors.bg } : {}),
  } as CSSProperties;

  return (
    <span
      className={`level level--${level}${colors ? " level--category" : ""}`}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {level === "formation" && <Hexagon />}
      <IconComponent className="level__icon" size={Math.round(size * 0.5)} weight="duotone" />
    </span>
  );
}

// Hexágono "pontudo em cima" com cantos suavizados. Um único path só com
// preenchimento: com cores translúcidas, traço + preenchimento se sobrepunham
// e criavam uma borda mais escura.
const HEX_PATH =
  "M42.21 8.5Q50 4 57.79 8.5L82.04 22.5Q89.84 27 89.84 36L89.84 64Q89.84 73 82.04 77.5L57.79 91.5Q50 96 42.21 91.5L17.96 77.5Q10.16 73 10.16 64L10.16 36Q10.16 27 17.96 22.5Z";

function Hexagon() {
  return (
    <svg className="level__hex" viewBox="0 0 100 100" aria-hidden="true">
      <path d={HEX_PATH} fill="currentColor" />
    </svg>
  );
}
