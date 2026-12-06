import { Check, PencilSimple, Plus, Tag, Trash, X } from "@phosphor-icons/react";
import { useState, type CSSProperties, type FormEvent } from "react";
import { adminApi, type AdminCategory } from "../../api/admin";
import { isValidationError } from "../../api/client";
import { CategoryBadge } from "../../components/CategoryBadge";
import { categoryStyle } from "../../components/categories";
import { FormErrors } from "../../components/FormErrors";
import { IconButton } from "../../components/IconButton";
import { EmptyState, LoadingState } from "../../components/StateViews";
import { ColorPicker } from "../../components/teacher/ColorPicker";
import { IconPicker } from "../../components/teacher/IconPicker";
import { useQuery } from "../../hooks/useQuery";
import { AppShell } from "../../layout/AppShell";
import { cleanText } from "../../lib/sanitize";
import { useToast } from "../../toast/ToastContext";

export function CategoriesPage() {
  const list = useQuery("admin:categories", () => adminApi.categories.list());
  const toast = useToast();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [creating, setCreating] = useState(false);
  // O formulário de criação só aparece depois de clicar em "Nova categoria"
  const [formOpen, setFormOpen] = useState(false);

  const openForm = () => setFormOpen(true);
  const closeForm = () => {
    setFormOpen(false);
    setName("");
    setIcon(null);
    setColor(null);
    setError(null);
  };

  /** Executa, recarrega a lista e avisa. Relança o erro para o chamador decidir. */
  const run = async (action: () => Promise<unknown>, success: string) => {
    setError(null);
    try {
      await action();
      await list.reload();
      toast.success(success);
    } catch (err) {
      toast.error(err);
      setError(isValidationError(err) ? err : null);
      throw err;
    }
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanText(name);
    if (!clean) return;
    setCreating(true);
    run(() => adminApi.categories.create({ name: clean, icon, color }), `Categoria “${clean}” criada`)
      .then(closeForm)
      .catch(() => {})
      .finally(() => setCreating(false));
  };

  const items = list.data?.items ?? [];

  return (
    <AppShell>
      <div className="page page--wide">
        <header className="page-head">
          <div>
            <span className="eyebrow">Painel do professor</span>
            <h1>Categorias</h1>
            <p className="muted">
              Formações e cursos podem ter até 3; módulos, até 5. A primeira escolhida define o ícone principal do item.
            </p>
          </div>
          {!formOpen && (
            <button type="button" className="btn btn--primary" onClick={openForm}>
              <Plus size={18} weight="bold" /> Nova categoria
            </button>
          )}
        </header>

        {formOpen && (
          <form
            className="card stack"
            onSubmit={create}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !creating) closeForm();
            }}
          >
            <h2 className="section-title">Nova categoria</h2>
            <div className="inline-form">
              <ColorPicker value={color} onChange={setColor} />
              <IconPicker value={icon} onChange={setIcon} color={color} />
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome (ex.: Acessibilidade)"
                aria-label="Nome da nova categoria"
                maxLength={40}
                autoFocus
              />
              <button type="submit" className="btn btn--primary" disabled={!name.trim() || creating}>
                <Check size={18} weight="bold" /> {creating ? "Criando…" : "Criar"}
              </button>
              <IconButton label="Cancelar" onClick={closeForm} disabled={creating}>
                <X size={18} />
              </IconButton>
            </div>
            <div className="category-form__preview muted" aria-hidden="true">
              Prévia <CategoryBadge slug="" name={cleanText(name) || "Nova categoria"} icon={icon} color={color} />
            </div>
            <FormErrors error={error} />
          </form>
        )}

        <section className="stack">
          <h2 className="section-title">
            Todas as categorias {list.data && <span className="count-pill">{items.length}</span>}
          </h2>

          {list.loading && !list.data && <LoadingState label="Carregando categorias…" />}
          {list.data && items.length === 0 && (
            <EmptyState
              icon={Tag}
              title="Nenhuma categoria ainda"
              description="Categorias ajudam o aluno a encontrar formações, módulos e cursos."
              action={
                !formOpen && (
                  <button type="button" className="btn btn--primary" onClick={openForm}>
                    <Plus size={18} weight="bold" /> Nova categoria
                  </button>
                )
              }
            />
          )}

          <ul className="status-list">
            {items.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                onUpdate={(input) => run(() => adminApi.categories.update(category.id, input), "Categoria atualizada")}
                onDelete={() =>
                  run(() => adminApi.categories.remove(category.id), `Categoria “${category.name}” excluída`).catch(() => {})
                }
              />
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

function CategoryRow({
  category,
  onUpdate,
  onDelete,
}: {
  category: AdminCategory;
  onUpdate: (input: { name: string; icon: string | null; color: string | null }) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState<string | null>(category.icon);
  const [color, setColor] = useState<string | null>(category.color);
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setName(category.name);
    setIcon(category.icon);
    setColor(category.color);
    setEditing(true);
  };

  const save = () => {
    const clean = cleanText(name);
    if (!clean) return;
    setSaving(true);
    onUpdate({ name: clean, icon, color })
      .then(() => setEditing(false))
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  const style = categoryStyle(category);

  if (editing) {
    return (
      <li className="category-row category-row--editing" style={{ "--cat": style.color, "--cat-bg": style.bg } as CSSProperties}>
        <div className="inline-form">
          <ColorPicker value={color} onChange={setColor} slug={category.slug} />
          <IconPicker value={icon} onChange={setIcon} slug={category.slug} color={color} />
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            aria-label="Nome da categoria"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setEditing(false);
            }}
          />
          <IconButton label="Salvar" onClick={save} disabled={saving || !name.trim()}>
            <Check size={18} weight="bold" />
          </IconButton>
          <IconButton label="Cancelar" onClick={() => setEditing(false)} disabled={saving}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="category-form__preview muted" aria-hidden="true">
          Prévia <CategoryBadge slug={category.slug} name={cleanText(name) || category.name} icon={icon} color={color} />
        </div>
      </li>
    );
  }

  return (
    <li className="category-row">
      <span className="stat" style={{ gap: 10, minWidth: 0 }}>
        <CategoryBadge {...category} />
        <span className="muted">{category.usage ?? 0} em uso</span>
      </span>
      <span className="order-list__actions">
        {confirming ? (
          <>
            <button type="button" className="btn btn--danger" onClick={() => void onDelete()}>
              Excluir{category.usage ? ` (sai de ${category.usage} itens)` : ""}
            </button>
            <IconButton label="Cancelar" size="sm" onClick={() => setConfirming(false)}>
              <X size={16} />
            </IconButton>
          </>
        ) : (
          <>
            <IconButton label="Editar nome, cor e ícone" size="sm" onClick={startEditing}>
              <PencilSimple size={16} />
            </IconButton>
            <IconButton label="Excluir" size="sm" onClick={() => setConfirming(true)}>
              <Trash size={16} />
            </IconButton>
          </>
        )}
      </span>
    </li>
  );
}
