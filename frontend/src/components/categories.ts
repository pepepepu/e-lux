import {
  Browser,
  Cloud,
  Cube,
  Database,
  DeviceMobile,
  GitBranch,
  HardDrives,
  PenNib,
  PlugsConnected,
  ShieldCheck,
  Swatches,
  TreeStructure,
  Tag,
  type Icon,
} from "@phosphor-icons/react";
import { iconByName } from "./iconLibrary";

export type CategoryStyle = { name: string; icon: Icon; color: string; bg: string };

// Chave = slug da categoria no banco (ver backend/prisma/seed.ts).
export const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  "front-end": { name: "Front-end", icon: Browser, color: "#1D4ED8", bg: "#EFF6FF" },
  "back-end": { name: "Back-end", icon: HardDrives, color: "#4338CA", bg: "#EEF2FF" },
  api: { name: "API", icon: PlugsConnected, color: "#0F766E", bg: "#F0FDFA" },
  "ui-ux": { name: "UI/UX", icon: Swatches, color: "#7E22CE", bg: "#FAF5FF" },
  design: { name: "Design", icon: PenNib, color: "#BE185D", bg: "#FDF2F8" },
  "banco-de-dados": { name: "Banco de Dados", icon: Database, color: "#B45309", bg: "#FFFBEB" },
  fundamentos: { name: "Fundamentos", icon: Cube, color: "#047857", bg: "#ECFDF5" },
  devops: { name: "DevOps", icon: Cloud, color: "#0369A1", bg: "#F0F9FF" },
  testes: { name: "Testes", icon: ShieldCheck, color: "#4D7C0F", bg: "#F7FEE7" },
  mobile: { name: "Mobile", icon: DeviceMobile, color: "#C2410C", bg: "#FFF7ED" },
  arquitetura: { name: "Arquitetura", icon: TreeStructure, color: "#334155", bg: "#F1F5F9" },
  git: { name: "Git", icon: GitBranch, color: "#B91C1C", bg: "#FEF2F2" },
};

// Categorias novas (criadas pelo professor) sem cor escolhida usam este estilo neutro
const NEUTRAL = { color: "#475569", bg: "#EEF0F3" };

/**
 * Paleta que o professor pode escolher para uma categoria. A chave é o que vai
 * para o banco; texto escuro o bastante para contraste AA sobre o fundo claro.
 */
export const CATEGORY_COLORS: Record<string, { label: string; color: string; bg: string }> = {
  azul: { label: "Azul", color: "#1D4ED8", bg: "#EFF6FF" },
  indigo: { label: "Índigo", color: "#4338CA", bg: "#EEF2FF" },
  violeta: { label: "Violeta", color: "#7E22CE", bg: "#FAF5FF" },
  rosa: { label: "Rosa", color: "#BE185D", bg: "#FDF2F8" },
  vermelho: { label: "Vermelho", color: "#B91C1C", bg: "#FEF2F2" },
  laranja: { label: "Laranja", color: "#C2410C", bg: "#FFF7ED" },
  ambar: { label: "Âmbar", color: "#B45309", bg: "#FFFBEB" },
  lima: { label: "Lima", color: "#4D7C0F", bg: "#F7FEE7" },
  verde: { label: "Verde", color: "#047857", bg: "#ECFDF5" },
  petroleo: { label: "Petróleo", color: "#0F766E", bg: "#F0FDFA" },
  celeste: { label: "Celeste", color: "#0369A1", bg: "#F0F9FF" },
  ardosia: { label: "Ardósia", color: "#334155", bg: "#F1F5F9" },
};

/** Aceita o slug ou a categoria inteira (com ícone e cor escolhidos pelo professor). */
export type CategoryInput = string | { slug: string; icon?: string | null; color?: string | null; name?: string };

/** Cor padrão (sem escolha do professor): a da categoria padrão pelo slug, ou neutra. */
export function defaultCategoryColor(slug: string) {
  const base = CATEGORY_STYLES[slug];
  return { color: base?.color ?? NEUTRAL.color, bg: base?.bg ?? NEUTRAL.bg };
}

/**
 * Visual de uma categoria: cor e ícone escolhidos pelo professor; sem escolha,
 * os padrões do slug (paleta fixa das categorias padrão) ou o estilo neutro.
 */
export function categoryStyle(category: CategoryInput): CategoryStyle {
  const slug = typeof category === "string" ? category : category.slug;
  const chosenIcon = typeof category === "string" ? null : iconByName(category.icon);
  const chosenColor = typeof category === "string" || !category.color ? null : CATEGORY_COLORS[category.color];
  const base = CATEGORY_STYLES[slug];
  const fallback = defaultCategoryColor(slug);
  return {
    name: base?.name ?? (typeof category === "string" ? slug : category.name ?? slug),
    color: chosenColor?.color ?? fallback.color,
    bg: chosenColor?.bg ?? fallback.bg,
    icon: chosenIcon ?? base?.icon ?? Tag,
  };
}
