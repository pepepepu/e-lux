import { ArrowClockwise, Rows, SquaresFour } from "@phosphor-icons/react";
import { useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import type { Catalog, CategoryRef } from "../../api/catalog";
import { useAuth } from "../../auth/useAuth";
import { CatalogCard, LEVEL_ICON, learnPath, plural } from "../../components/CatalogCard";
import { CategoryBadge } from "../../components/CategoryBadge";
import { categoryStyle } from "../../components/categories";
import { FormErrors } from "../../components/FormErrors";
import { type Level } from "../../components/LevelShape";
import { StaggerList } from "../../components/StaggerList";
import { useCatalog } from "../../hooks/useCatalog";
import { AppShell } from "../../layout/AppShell";
import { readStorage, writeStorage } from "../../lib/storage";
import { groupByCategory } from "../../lib/search";
import { EmptyState, LoadingState } from "../../components/StateViews";

type Item = {
  id: string;
  title: string;
  description: string | null;
  categories: CategoryRef[];
  meta: string;
  parents?: { id: string; title: string }[];
  isEnrolled?: boolean;
};

type LevelConfig = {
  title: string;
  subtitle: string;
  empty: string;
  items: (catalog: Catalog) => Item[];
};

const CONFIG: Record<Level, LevelConfig> = {
  formation: {
    title: "Formações",
    subtitle: "Caminhos completos, do zero ao avançado.",
    empty: "Nenhuma formação publicada ainda.",
    items: (c) =>
      c.formations.map((f) => ({ ...f, meta: plural(f.moduleCount, "módulo", "módulos") })),
  },
  module: {
    title: "Módulos",
    subtitle: "Cursos reunidos em torno de um tema.",
    empty: "Nenhum módulo publicado ainda.",
    items: (c) =>
      c.modules.map((m) => ({ ...m, meta: plural(m.courseCount, "curso", "cursos"), parents: m.formations })),
  },
  course: {
    title: "Cursos",
    subtitle: "Sequências de aulas para estudar no seu ritmo.",
    empty: "Nenhum curso publicado ainda.",
    items: (c) =>
      c.courses.map((co) => ({ ...co, meta: plural(co.lessonCount, "aula", "aulas"), parents: co.modules })),
  },
};

const GROUP_KEY = "elux:catalog-grouped";

/** Telas de Formações, Módulos e Cursos (mesma estrutura, níveis diferentes). */
export function CatalogPage({ level }: { level: Level }) {
  const config = CONFIG[level];
  const { data, loading, error, reload } = useCatalog();
  const [filter, setFilter] = useState<string | null>(null);
  const [grouped, setGrouped] = useState<boolean>(() => readStorage(GROUP_KEY, false));

  const items = useMemo(() => (data ? config.items(data) : []), [data, config]);
  const categoriesInUse = useMemo(
    () =>
      (data?.categories ?? [])
        .map((category) => ({
          category,
          count: items.filter((i) => i.categories.some((c) => c.slug === category.slug)).length,
        }))
        .filter((c) => c.count > 0),
    [data, items],
  );

  const visibleItems = filter ? items.filter((i) => i.categories.some((c) => c.slug === filter)) : items;
  const groups = useMemo(
    () =>
      groupByCategory(
        visibleItems,
        (data?.categories ?? []).filter((c) => !filter || c.slug === filter),
      ),
    [visibleItems, data, filter],
  );

  const changeView = (next: boolean) => {
    setGrouped(next);
    writeStorage(GROUP_KEY, next);
  };

  return (
    <AppShell>
      <div className="page page--wide">
        <header className="catalog-header">
          <div>
            <span className="eyebrow">Catálogo</span>
            <h1>{config.title}</h1>
            <p className="muted">{config.subtitle}</p>
          </div>
        </header>

        {data && items.length > 0 && (
          <div className="catalog-toolbar">
            <CategoryChips
              total={items.length}
              categories={categoriesInUse}
              selected={filter}
              onSelect={setFilter}
            />
            <div className="view-toggle" role="group" aria-label="Visualização">
              <button
                type="button"
                className="view-toggle__btn"
                aria-pressed={!grouped}
                onClick={() => changeView(false)}
                title="Grade"
              >
                <SquaresFour size={18} weight={grouped ? "regular" : "duotone"} />
                <span className="visually-hidden">Grade</span>
              </button>
              <button
                type="button"
                className="view-toggle__btn"
                aria-pressed={grouped}
                onClick={() => changeView(true)}
                title="Agrupar por categoria"
              >
                <Rows size={18} weight={grouped ? "duotone" : "regular"} />
                <span className="visually-hidden">Agrupar por categoria</span>
              </button>
            </div>
          </div>
        )}

        {loading && !data && <LoadingState label={`Carregando ${config.title.toLowerCase()}…`} />}

        {error !== null && (
          <div className="stack">
            <FormErrors error={error} />
            <button type="button" className="btn" onClick={reload}>
              <ArrowClockwise size={18} /> Tentar de novo
            </button>
          </div>
        )}

        {data && items.length === 0 && <CatalogEmpty level={level} message={config.empty} />}

        {data && items.length > 0 && grouped && (
          <StaggerList animationKey={`${level}-${filter}-grouped`} className="catalog-groups">
            {groups.map((group) => (
              <section key={group.category?.slug ?? "none"} className="catalog-group">
                <header className="catalog-group__header">
                  {group.category ? (
                    <CategoryBadge {...group.category} />
                  ) : (
                    <span className="pill">Sem categoria</span>
                  )}
                  <span className="muted">{group.items.length}</span>
                </header>
                <div className="catalog-grid">
                  {group.items.map((item) => (
                    <CatalogCard key={item.id} level={level} {...item} to={learnPath(level, item.id)} />
                  ))}
                </div>
              </section>
            ))}
          </StaggerList>
        )}

        {data && items.length > 0 && !grouped && (
          <StaggerList animationKey={`${level}-${filter}-flat`} className="catalog-grid">
            {visibleItems.map((item) => (
              <CatalogCard key={item.id} level={level} {...item} to={learnPath(level, item.id)} />
            ))}
          </StaggerList>
        )}
      </div>
    </AppShell>
  );
}

/** Filtro por categoria: chips coloridos com contagem, acima da grade. */
function CategoryChips({
  total,
  categories,
  selected,
  onSelect,
}: {
  total: number;
  categories: { category: CategoryRef; count: number }[];
  selected: string | null;
  onSelect: (slug: string | null) => void;
}) {
  return (
    <div className="filter-chips" role="group" aria-label="Filtrar por categoria">
      <button type="button" className="filter-chip" aria-pressed={selected === null} onClick={() => onSelect(null)}>
        Todas
        <span className="filter-chip__count">{total}</span>
      </button>
      {categories.map(({ category, count }) => {
        const style = categoryStyle(category);
        const Icon = style.icon;
        const active = selected === category.slug;
        return (
          <button
            key={category.slug}
            type="button"
            className="filter-chip filter-chip--category"
            aria-pressed={active}
            // clicar de novo no filtro ativo volta para "Todas"
            onClick={() => onSelect(active ? null : category.slug)}
            style={{ "--cat": style.color, "--cat-bg": style.bg } as CSSProperties}
          >
            <Icon size={16} weight="duotone" aria-hidden="true" />
            {category.name}
            <span className="filter-chip__count">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function CatalogEmpty({ level, message }: { level: Level; message: string }) {
  const { user } = useAuth();
  return (
    <EmptyState
      level={level}
      icon={LEVEL_ICON[level]}
      title={message}
      description={
        user?.role === "TEACHER" ? (
          <>
            Crie e publique conteúdo no <Link to="/teacher">Painel do professor</Link>.
          </>
        ) : (
          "Assim que o professor publicar, aparece aqui."
        )
      }
    />
  );
}
