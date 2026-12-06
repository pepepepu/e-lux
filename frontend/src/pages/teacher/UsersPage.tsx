import { useState } from "react";
import { adminApi } from "../../api/admin";
import type { Role } from "../../api/auth";
import { useAuth } from "../../auth/useAuth";
import { FormErrors } from "../../components/FormErrors";
import { ROLE_LABEL, RoleIcon } from "../../components/RoleIcon";
import { EmptyState, LoadingState } from "../../components/StateViews";
import { useQuery } from "../../hooks/useQuery";
import { AppShell } from "../../layout/AppShell";
import { useToast } from "../../toast/ToastContext";
import { isValidationError } from "../../api/client";
import { Dropdown } from "../../components/popover/Dropdown";

export function UsersPage() {
  const { user: me } = useAuth();
  const list = useQuery("admin:users", () => adminApi.users.list());
  const [error, setError] = useState<unknown>(null);
  const toast = useToast();

  const setRole = async (id: string, role: Role) => {
    setError(null);
    try {
      const { user } = await adminApi.users.setRole(id, role);
      await list.reload();
      toast.success(`${user.name.split(" ")[0]} agora é ${ROLE_LABEL[role]}`, {
        description: "Vale no próximo login dessa pessoa.",
      });
    } catch (err) {
      toast.error(err);
      setError(isValidationError(err) ? err : null);
    }
  };

  return (
    <AppShell>
      <div className="page page--wide">
        <header>
          <span className="eyebrow">Painel do professor</span>
          <h1>Usuários</h1>
          <p className="muted">Todo cadastro entra como aluno. Promova aqui quem vai criar conteúdo.</p>
        </header>

        <FormErrors error={error} />

        {list.loading && !list.data && <LoadingState label="Carregando usuários…" />}
        {list.data && list.data.users.length === 0 && <EmptyState title="Nenhum usuário ainda" />}

        <ul className="status-list">
          {(list.data?.users ?? []).map((u) => (
            <li key={u.id}>
              <span className="stat" style={{ gap: 12, minWidth: 0 }}>
                <RoleIcon role={u.role} />
                <span style={{ minWidth: 0 }}>
                  <strong>{u.name}</strong>
                  {u.id === me?.id && <span className="muted"> (você)</span>}
                  <br />
                  <span className="muted" style={{ fontSize: "0.85rem" }}>
                    {u.email}
                  </span>
                </span>
              </span>
              <Dropdown<Role>
                size="sm"
                className="users__role"
                value={u.role}
                disabled={u.id === me?.id}
                title={u.id === me?.id ? "Você não pode mudar o seu próprio papel" : undefined}
                onChange={(role) => {
                  if (role !== u.role) void setRole(u.id, role);
                }}
                label={`Papel de ${u.name}`}
                options={[
                  { value: "STUDENT", label: ROLE_LABEL.STUDENT, description: "Estuda as trilhas" },
                  { value: "TEACHER", label: ROLE_LABEL.TEACHER, description: "Cria e publica conteúdo" },
                ]}
              />
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
