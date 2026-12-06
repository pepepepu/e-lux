import { ArrowDown, ArrowUp, CaretRight, Plus, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { adminApi, type ChildRef, type ContainerKind } from "../../api/admin";
import { useQuery } from "../../hooks/useQuery";
import { KIND_META } from "../../pages/teacher/teacherMeta";
import { LEVEL_ICON } from "../CatalogCard";
import { IconButton } from "../IconButton";
import { Dropdown } from "../popover/Dropdown";
import { LevelShape } from "../LevelShape";
import { STATUS_LABEL, statusOf } from "../../pages/teacher/teacherMeta";
import { StatusPill } from "./StatusPill";

/**
 * Vínculos ordenados (N:N): módulos de uma formação, cursos de um módulo.
 * A ordem define a sequência de desbloqueio para o aluno.
 * Controlado pelo editor: só permite ordenar/adicionar/remover em modo edição;
 * as mudanças são salvas junto com o resto em "Salvar alterações".
 */
export function ChildrenManager({
  kind,
  order,
  onOrderChange,
  editable,
}: {
  kind: Extract<ContainerKind, "formations" | "modules">;
  order: ChildRef[];
  onOrderChange: (order: ChildRef[]) => void;
  editable: boolean;
}) {
  const childKind = KIND_META[kind].childKind as ContainerKind;
  const childMeta = KIND_META[childKind];
  const all = useQuery(editable ? `admin:list:${childKind}` : null, () => adminApi.list(childKind));
  const [toAdd, setToAdd] = useState("");

  const candidates = useMemo(
    () => (all.data?.items ?? []).filter((item) => !order.some((c) => c.id === item.id)),
    [all.data, order],
  );

  const move = (index: number, delta: -1 | 1) => {
    const next = [...order];
    const [item] = next.splice(index, 1);
    if (item) next.splice(index + delta, 0, item);
    onOrderChange(next);
  };

  const add = () => {
    const item = all.data?.items.find((i) => i.id === toAdd);
    if (!item) return;
    onOrderChange([...order, item]);
    setToAdd("");
  };

  // "12 aulas" (cursos de um módulo) · "4 cursos" (módulos de uma formação)
  const countLabel = (n: number | undefined) => {
    if (n === undefined) return null;
    const [one, many] = childKind === "modules" ? ["curso", "cursos"] : ["aula", "aulas"];
    return `${n} ${n === 1 ? one : many}`;
  };

  return (
    <section className="card stack">
      <header className="section-head">
        <div>
          <h2>{KIND_META[kind].childTitle}</h2>
          <p className="muted">
            {editable
              ? `A ordem define a sequência de desbloqueio. Um mesmo ${childMeta.singular} pode estar em vários lugares.`
              : `${order.length} ${order.length === 1 ? childMeta.singular : `${childMeta.singular}s`}, na ordem da trilha.`}
          </p>
        </div>
      </header>

      {order.length === 0 ? (
        <p className="muted">Nenhum {childMeta.singular} vinculado ainda.</p>
      ) : (
        <ol className="order-list">
          {order.map((child, index) => (
            <li key={child.id} className="order-list__item">
              <span className="order-list__pos">{index + 1}</span>
              <LevelShape level={childMeta.level} icon={LEVEL_ICON[childMeta.level]} size={36} />
              <span className="order-list__body">
                <Link to={`/teacher/${childKind}/${child.id}`} className="order-list__title" title={child.title}>
                  {child.title}
                </Link>
                {countLabel(child.childCount) && <span className="order-list__meta">{countLabel(child.childCount)}</span>}
              </span>
              {/* Publicado é o normal: só destaca rascunho/arquivado */}
              {statusOf(child) !== "published" && <StatusPill item={child} />}
              {!editable && <CaretRight size={16} className="order-list__chevron" aria-hidden="true" />}
              {editable && (
                <span className="order-list__actions">
                  <IconButton label="Mover para cima" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp size={16} />
                  </IconButton>
                  <IconButton
                    label="Mover para baixo"
                    size="sm"
                    disabled={index === order.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={16} />
                  </IconButton>
                  <IconButton
                    label={`Remover ${childMeta.singular} daqui`}
                    size="sm"
                    onClick={() => onOrderChange(order.filter((c) => c.id !== child.id))}
                  >
                    <X size={16} />
                  </IconButton>
                </span>
              )}
            </li>
          ))}
        </ol>
      )}

      {editable && (
        <div className="inline-form">
          <Dropdown
            className="inline-form__grow"
            value={toAdd || null}
            onChange={setToAdd}
            label={`Adicionar ${childMeta.singular}`}
            disabled={candidates.length === 0}
            searchable
            placeholder={
              all.loading && !all.data
                ? "Carregando…"
                : candidates.length === 0
                  ? `Nenhum ${childMeta.singular} disponível para adicionar`
                  : `Adicionar ${childMeta.singular} existente…`
            }
            options={candidates.map((c) => ({
              value: c.id,
              label: c.title,
              description: [STATUS_LABEL[statusOf(c)], countLabel(c.childCount)].filter(Boolean).join(" · "),
              icon: <LevelShape level={childMeta.level} icon={LEVEL_ICON[childMeta.level]} size={28} />,
            }))}
          />
          <button type="button" className="btn" onClick={add} disabled={!toAdd}>
            <Plus size={18} /> Adicionar
          </button>
        </div>
      )}
    </section>
  );
}
