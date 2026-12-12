import { Archive, ArrowCounterClockwise, Trash } from "@phosphor-icons/react";
import { useConfirm } from "../../dialog/ConfirmContext";

export function DangerZone({
  isArchived,
  busy,
  deleteWarning,
  onToggleArchive,
  onDelete,
}: {
  isArchived: boolean;
  busy: boolean;
  deleteWarning: string;
  onToggleArchive: () => void;
  onDelete: () => void;
}) {
  const confirm = useConfirm();

  const askDelete = async () => {
    const ok = await confirm({
      title: "Excluir de vez?",
      description: deleteWarning,
      confirmLabel: "Excluir de vez",
      cancelLabel: "Cancelar",
      tone: "danger",
      icon: Trash,
    });
    if (ok) onDelete();
  };

  return (
    <section className="danger-zone">
      <div className="danger-zone__row">
        <div>
          <strong>{isArchived ? "Arquivado" : "Arquivar"}</strong>
          <p className="muted">
            {isArchived
              ? "Oculto para os alunos. Nada foi apagado: dá para restaurar quando quiser."
              : "Esconde dos alunos sem apagar nada do banco. Reversível."}
          </p>
        </div>
        <button type="button" className="btn" onClick={onToggleArchive} disabled={busy}>
          {isArchived ? <ArrowCounterClockwise size={18} /> : <Archive size={18} />}
          {isArchived ? "Desarquivar" : "Arquivar"}
        </button>
      </div>

      <div className="danger-zone__row">
        <div>
          <strong>Excluir</strong>
          <p className="muted">{deleteWarning}</p>
        </div>
        <button type="button" className="btn btn--danger-outline" onClick={() => void askDelete()} disabled={busy}>
          <Trash size={18} /> Excluir
        </button>
      </div>
    </section>
  );
}
