import { BookOpenText, GraduationCap, SealCheck, Stack, type Icon } from "@phosphor-icons/react";
import { Link } from "react-router";
import type { CategoryRef, ParentRef } from "../api/catalog";
import { categoryStyle } from "./categories";
import { CategoryBadges } from "./CategoryBadge";
import { LEVEL_LABEL, LevelShape, type Level } from "./LevelShape";

export const LEVEL_ICON: Record<Level, Icon> = {
  formation: GraduationCap,
  module: Stack,
  course: BookOpenText,
};

type Props = {
  level: Level;
  title: string;
  description: string | null;
  categories: CategoryRef[];
  /** Ex.: "4 módulos", "12 aulas" */
  meta: string;
  /** Onde o item aparece (módulos de um curso, formações de um módulo) */
  parents?: ParentRef[];
  /** Destino ao clicar (página de estudo do item) */
  to?: string;
  /** Aluno matriculado (direto ou por um nível acima) */
  isEnrolled?: boolean;
};

/** Rota de estudo de cada nível. */
export const learnPath = (level: Level, id: string) =>
  level === "formation" ? `/learn/formations/${id}` : level === "module" ? `/learn/modules/${id}` : `/learn/courses/${id}`;

/** Card do catálogo. A forma do ícone diz o nível: ⬡ formação · ▢ módulo · ○ curso. */
export function CatalogCard({ level, title, description, categories, meta, parents = [], to, isEnrolled = false }: Props) {
  const main = categories[0];
  const icon = main ? categoryStyle(main).icon : LEVEL_ICON[level];

  const body = (
    <>
      <LevelShape level={level} icon={icon} category={main} size={48} label={LEVEL_LABEL[level]} />
      <div className="catalog-card__body">
        <h3 className="catalog-card__title">{title}</h3>
        {description && <p className="catalog-card__desc">{description}</p>}
        <CategoryBadges categories={categories} />
        <div className="catalog-card__meta">
          {isEnrolled && (
            <span className="enroll-badge enroll-badge--sm">
              <SealCheck size={14} weight="fill" /> Matriculado
            </span>
          )}
          <span className="pill">{meta}</span>
          {parents.length > 0 && (
            <span className="catalog-card__parents">
              em {parents.map((p) => p.title).join(" · ")}
            </span>
          )}
        </div>
      </div>
    </>
  );

  return to ? (
    <Link to={to} className="catalog-card catalog-card--link" data-level={level}>
      {body}
    </Link>
  ) : (
    <article className="catalog-card" data-level={level}>
      {body}
    </article>
  );
}

export const plural = (n: number, singular: string, pluralForm: string) =>
  `${n} ${n === 1 ? singular : pluralForm}`;
