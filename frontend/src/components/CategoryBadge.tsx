import type { CSSProperties } from "react";
import { categoryStyle } from "./categories";

export type CategoryRef = { slug: string; name?: string; icon?: string | null; color?: string | null };

export function CategoryBadge({ slug, name, icon, color }: CategoryRef) {
  const style = categoryStyle({ slug, icon, color, name });
  const Icon = style.icon;

  return (
    <span className="badge" style={{ "--cat": style.color, "--cat-bg": style.bg } as CSSProperties}>
      <Icon size={14} weight="duotone" aria-hidden="true" />
      {name ?? style.name}
    </span>
  );
}

export function CategoryBadges({ categories }: { categories: CategoryRef[] }) {
  if (categories.length === 0) return null;
  return (
    <div className="badge-row">
      {categories.map((category) => (
        <CategoryBadge key={category.slug} {...category} />
      ))}
    </div>
  );
}
