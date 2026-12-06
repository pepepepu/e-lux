import { BookOpenText, GraduationCap, Stack, type Icon } from "@phosphor-icons/react";
import type { ContainerKind } from "../../api/admin";
import type { Level } from "../../components/LevelShape";

export type KindMeta = {
  level: Level;
  icon: Icon;
  title: string;
  singular: string;
  newLabel: string;
  article: "a" | "o";
  childTitle: string;
  childKind: ContainerKind | "lessons";
  childSingular: string;
};

export const KIND_META: Record<ContainerKind, KindMeta> = {
  formations: {
    level: "formation",
    icon: GraduationCap,
    title: "Formações",
    singular: "formação",
    newLabel: "Nova formação",
    article: "a",
    childTitle: "Módulos desta formação",
    childKind: "modules",
    childSingular: "módulo",
  },
  modules: {
    level: "module",
    icon: Stack,
    title: "Módulos",
    singular: "módulo",
    newLabel: "Novo módulo",
    article: "o",
    childTitle: "Cursos deste módulo",
    childKind: "courses",
    childSingular: "curso",
  },
  courses: {
    level: "course",
    icon: BookOpenText,
    title: "Cursos",
    singular: "curso",
    newLabel: "Novo curso",
    article: "o",
    childTitle: "Aulas deste curso",
    childKind: "lessons",
    childSingular: "aula",
  },
};

export type Status = "published" | "draft" | "archived";

export const statusOf = (item: { isPublished: boolean; isArchived: boolean }): Status =>
  item.isArchived ? "archived" : item.isPublished ? "published" : "draft";

export const STATUS_LABEL: Record<Status, string> = {
  published: "Publicado",
  draft: "Rascunho",
  archived: "Arquivado",
};
