import type { Role } from "../api/auth";

const TEACHER_PREFIX = "/teacher";
const AUTH_PAGES = ["/login", "/register"];

export function safeRedirect(from: unknown, role: Role): string {
  const home = role === "TEACHER" ? TEACHER_PREFIX : "/";
  if (typeof from !== "string") return home;

  if (!from.startsWith("/") || from.startsWith("//")) return home;
  if (AUTH_PAGES.some((page) => from.startsWith(page))) return home;

  const isTeacherRoute = from === TEACHER_PREFIX || from.startsWith(`${TEACHER_PREFIX}/`);
  if (isTeacherRoute && role !== "TEACHER") return home;
  if (!isTeacherRoute && role === "TEACHER") return home;

  return from;
}
