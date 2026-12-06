import {
  BookOpenText,
  GraduationCap,
  House,
  MagnifyingGlass,
  SquaresFour,
  Stack,
  Tag,
  Users,
  type Icon,
} from "@phosphor-icons/react";
import type { Role } from "../api/auth";

export type NavItem = {
  to: string;
  label: string;
  icon: Icon;
  end?: boolean;
  /** Onde aparece: "both" (padrão), só na sidebar (desktop) ou só na barra inferior (mobile). */
  show?: "both" | "desktop" | "mobile";
};

// Experiências separadas: o aluno estuda, o professor gerencia.
const STUDENT_NAV: NavItem[] = [
  { to: "/", label: "Início", icon: House, end: true },
  { to: "/search", label: "Buscar", icon: MagnifyingGlass, show: "mobile" }, // no desktop: campo na sidebar
  { to: "/formations", label: "Formações", icon: GraduationCap },
  { to: "/modules", label: "Módulos", icon: Stack },
  { to: "/courses", label: "Cursos", icon: BookOpenText },
];

const TEACHER_NAV: NavItem[] = [
  { to: "/teacher", label: "Painel", icon: SquaresFour, end: true },
  { to: "/teacher/formations", label: "Formações", icon: GraduationCap },
  { to: "/teacher/modules", label: "Módulos", icon: Stack },
  { to: "/teacher/courses", label: "Cursos", icon: BookOpenText },
  { to: "/teacher/categories", label: "Categorias", icon: Tag },
  { to: "/teacher/users", label: "Usuários", icon: Users },
];

export const navItemsFor = (role: Role | undefined, surface: "desktop" | "mobile") =>
  (role === "TEACHER" ? TEACHER_NAV : STUDENT_NAV).filter(
    (item) => item.show === undefined || item.show === "both" || item.show === surface,
  );
