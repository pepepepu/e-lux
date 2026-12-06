import { CheckCircle, CircleDashed, Lock, PlayCircle } from "@phosphor-icons/react";
import type { ReactElement } from "react";
import { CategoryBadges, type CategoryRef } from "./CategoryBadge";
import { ProgressBar } from "./Progress";

/** Status vindo da API (etapa 4): COMPLETED se concluído; AVAILABLE se desbloqueado; senão LOCKED. */
export type CourseStatus = "COMPLETED" | "AVAILABLE" | "LOCKED";

export type CourseCardProps = {
  position: number;
  title: string;
  categories: CategoryRef[];
  completedLessons: number;
  totalLessons: number;
  status: CourseStatus;
  selected?: boolean;
  onSelect?: () => void;
  /** Mostra o número da posição no card (desligado dentro da trilha, onde o nó já mostra). */
  showPosition?: boolean;
};

type VisualState = "completed" | "in-progress" | "available" | "locked";

const visualState = (status: CourseStatus, completed: number): VisualState => {
  if (status === "COMPLETED") return "completed";
  if (status === "LOCKED") return "locked";
  return completed > 0 ? "in-progress" : "available";
};

const STATE_LABEL: Record<VisualState, string> = {
  completed: "Concluído",
  "in-progress": "Em andamento",
  available: "Disponível",
  locked: "Bloqueado",
};

const STATE_ICON = {
  completed: <CheckCircle size={22} weight="fill" />,
  "in-progress": <PlayCircle size={22} weight="duotone" />,
  available: <CircleDashed size={22} />,
  locked: <Lock size={20} weight="duotone" />,
} satisfies Record<VisualState, ReactElement>;

export function CourseCard({
  position,
  title,
  categories,
  completedLessons,
  totalLessons,
  status,
  selected = false,
  onSelect,
  showPosition = true,
}: CourseCardProps) {
  const state = visualState(status, completedLessons);
  const locked = state === "locked";
  const progress = totalLessons > 0 ? completedLessons / totalLessons : 0;

  return (
    <button
      type="button"
      className="course-card"
      data-state={state}
      aria-current={selected}
      disabled={locked}
      onClick={onSelect}
      title={locked ? "Conclua os cursos anteriores deste módulo para desbloquear" : undefined}
    >
      {showPosition ? (
        <span className="course-card__pos" aria-label={`Posição ${position}`}>
          {position}
        </span>
      ) : (
        <span className="visually-hidden">Curso {position}: </span>
      )}

      <span className="course-card__body">
        <span className="course-card__top">
          <span className="course-card__title">{title}</span>
          <span className="course-card__status" aria-hidden="true">
            {STATE_ICON[state]}
          </span>
        </span>

        <CategoryBadges categories={categories} />

        <ProgressBar value={progress} label={`Progresso em ${title}`} />

        <span className="course-card__meta">
          <span className="course-card__meta-label">
            {locked ? "Bloqueado · conclua os anteriores" : STATE_LABEL[state]}
          </span>
          <span className="pill">
            {completedLessons}/{totalLessons}
          </span>
        </span>
      </span>
    </button>
  );
}
