import { CheckCircle, PlusCircle, SealCheck } from "@phosphor-icons/react";
import { useState } from "react";
import { learnApi, type Enrollment, type EnrollmentType } from "../api/learn";
import { useToast } from "../toast/ToastContext";

const LABEL: Record<EnrollmentType, { cta: string; noun: string; done: string }> = {
  courses: { cta: "Matricule-se neste curso", noun: "curso", done: "Matrícula no curso confirmada" },
  modules: { cta: "Matricule-se neste módulo", noun: "módulo", done: "Matrícula no módulo confirmada" },
  formations: { cta: "Matricule-se nesta formação", noun: "formação", done: "Matrícula na formação confirmada" },
};

/**
 * "Matricule-se": o aluno escolhe o que estudar.
 * - Não matriculado → botão principal.
 * - Matriculado aqui → selo + "Cancelar matrícula" (com confirmação).
 * - Coberto por uma matrícula acima (ex.: o curso está num módulo matriculado) → só o selo.
 */
export function EnrollButton({
  type,
  id,
  title,
  enrollment,
  onChange,
}: {
  type: EnrollmentType;
  id: string;
  title: string;
  enrollment: Enrollment;
  onChange: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const label = LABEL[type];

  const run = async (enroll: boolean) => {
    setBusy(true);
    try {
      if (enroll) {
        await learnApi.enroll(type, id);
        toast.success(label.done, { description: title });
      } else {
        await learnApi.unenroll(type, id);
        toast.info("Matrícula cancelada", { description: "Seu progresso fica salvo caso você volte." });
      }
      setConfirming(false);
      onChange();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  if (!enrollment.isEnrolled) {
    return (
      <button type="button" className="btn btn--primary btn--enroll" onClick={() => void run(true)} disabled={busy}>
        <PlusCircle size={18} weight="bold" /> {busy ? "Matriculando…" : label.cta}
      </button>
    );
  }

  if (!enrollment.isDirect) {
    return (
      <span className="enroll-badge" title="Incluído em uma matrícula sua num nível acima">
        <SealCheck size={18} weight="fill" /> Incluído na sua matrícula
      </span>
    );
  }

  return (
    <span className="enroll-row">
      <span className="enroll-badge">
        <CheckCircle size={18} weight="fill" /> Matriculado
      </span>
      {confirming ? (
        <>
          <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)} disabled={busy}>
            Manter
          </button>
          <button type="button" className="btn btn--danger-outline" onClick={() => void run(false)} disabled={busy}>
            Cancelar matrícula
          </button>
        </>
      ) : (
        <button type="button" className="btn btn--ghost" onClick={() => setConfirming(true)}>
          Cancelar matrícula
        </button>
      )}
    </span>
  );
}
