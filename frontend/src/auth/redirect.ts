import type { Role } from "../api/auth";

const TEACHER_PREFIX = "/teacher";
const AUTH_PAGES = ["/login", "/register"];

/**
 * Para onde ir depois do login. Só aceita "voltar para" uma rota interna
 * que o papel de QUEM ENTROU pode acessar. Ex.: um aluno nunca é mandado
 * para /teacher/... só porque o professor anterior estava lá.
 */
export function safeRedirect(from: unknown, role: Role): string {
  const home = role === "TEACHER" ? TEACHER_PREFIX : "/";
  if (typeof from !== "string") return home;

  // Só caminhos internos ("/x"), nunca "//dominio.com" ou URLs absolutas
  if (!from.startsWith("/") || from.startsWith("//")) return home;
  if (AUTH_PAGES.some((page) => from.startsWith(page))) return home;

  const isTeacherRoute = from === TEACHER_PREFIX || from.startsWith(`${TEACHER_PREFIX}/`);
  if (isTeacherRoute && role !== "TEACHER") return home;
  // Professor tem experiência separada: telas de aluno levam ao painel
  if (!isTeacherRoute && role === "TEACHER") return home;

  return from;
}
