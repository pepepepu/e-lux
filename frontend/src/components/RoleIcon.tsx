import { ChalkboardTeacher, Student } from "@phosphor-icons/react";
import type { Role } from "../api/auth";

export const ROLE_LABEL: Record<Role, string> = {
  TEACHER: "Professor",
  STUDENT: "Aluno",
};

/** Ícone distinto por papel: lousa para Professor, estudante para Aluno. */
export function RoleIcon({ role, size = 20 }: { role: Role; size?: number }) {
  const Icon = role === "TEACHER" ? ChalkboardTeacher : Student;
  return (
    <span className="role-icon" data-role={role} title={ROLE_LABEL[role]}>
      <Icon size={size} weight="duotone" aria-hidden="true" />
      <span className="visually-hidden">{ROLE_LABEL[role]}</span>
    </span>
  );
}
