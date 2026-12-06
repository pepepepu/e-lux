import { Archive, ArrowCounterClockwise, Trash } from "@phosphor-icons/react";
import { useState } from "react";

/**
 * Arquivar (reversível, some para os alunos) e Excluir (definitivo, com
 * confirmação explícita em dois passos).
 */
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
  const [confirming, setConfirming] = useState(false);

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
        {confirming ? (
          <div className="danger-zone__confirm">
            <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Cancelar
            </button>
            <button type="button" className="btn btn--danger" onClick={onDelete} disabled={busy}>
              <Trash size={18} /> Excluir de vez
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--danger-outline" onClick={() => setConfirming(true)} disabled={busy}>
            <Trash size={18} /> Excluir
          </button>
        )}
      </div>
    </section>
  );
}
