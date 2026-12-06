import { Check } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import type { AdminCategory, ContainerKind } from "../../api/admin";
import { categoryStyle } from "../categories";

/** Limite de categorias por tipo (o back-end valida os mesmos números). */
export const MAX_CATEGORIES: Record<ContainerKind, number> = { formations: 3, modules: 5, courses: 3 };

/** Seleção de categorias até o limite do tipo. */
export function CategoryPicker({
  categories,
  value,
  onChange,
  max,
}: {
  categories: AdminCategory[];
  value: string[];
  onChange: (ids: string[]) => void;
  max: number;
}) {
  const MAX = max;
  const full = value.length >= MAX;

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : full ? value : [...value, id]);

  return (
    <fieldset className="category-picker">
      <legend className="field__label">
        Categorias <span className="muted">({value.length}/{MAX})</span>
      </legend>
      <div className="badge-row">
        {categories.map((category) => {
          const style = categoryStyle(category);
          const Icon = style.icon;
          const selected = value.includes(category.id);
          return (
            <button
              key={category.id}
              type="button"
              className="badge category-picker__option"
              aria-pressed={selected}
              disabled={!selected && full}
              onClick={() => toggle(category.id)}
              style={{ "--cat": style.color, "--cat-bg": style.bg } as CSSProperties}
            >
              {selected ? <Check size={14} weight="bold" /> : <Icon size={14} weight="duotone" />}
              {category.name}
            </button>
          );
        })}
      </div>
      {full && <p className="field__hint">Limite de {MAX} categorias atingido.</p>}
    </fieldset>
  );
}
