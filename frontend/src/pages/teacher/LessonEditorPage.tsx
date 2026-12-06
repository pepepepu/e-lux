import { ArrowLeft, Columns, Eye, FileArrowUp, PencilSimple, Plus } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router";
import { adminApi } from "../../api/admin";
import { isNotFoundError, ApiError } from "../../api/client";
import { FormErrors } from "../../components/FormErrors";
import { MarkdownRenderer } from "../../components/MarkdownRenderer";
import { DangerZone } from "../../components/teacher/DangerZone";
import { StatusPill } from "../../components/teacher/StatusPill";
import { useQuery } from "../../hooks/useQuery";
import { AppShell, useShell } from "../../layout/AppShell";
import { useExportable } from "../../layout/ExportContext";
import { readMarkdownFile } from "../../lib/markdownImport";
import { cleanMarkdown, cleanText } from "../../lib/sanitize";
import { readStorage, writeStorage } from "../../lib/storage";
import { useToast } from "../../toast/ToastContext";
import { LoadingState } from "../../components/StateViews";
import { NotFoundPage } from "../NotFoundPage";

type View = "edit" | "split" | "preview";
const VIEW_KEY = "elux:md-view";

/** /teacher/courses/:courseId/lessons/:lessonId  (lessonId = "new" para criar) */
export function LessonEditorPage() {
  const { courseId = "", lessonId = "new" } = useParams();
  const course = useQuery(`admin:detail:courses:${courseId}`, () => adminApi.get("courses", courseId));
  if (isNotFoundError(course.error))
    return (
      <NotFoundPage what={{ singular: "curso", article: "o" }} back={{ to: "/teacher/courses", label: "Voltar para cursos" }} />
    );

  return (
    <AppShell
      initialMobilePane="content"
      list={
        <LessonNav
          courseId={courseId}
          courseTitle={course.data?.title}
          lessons={course.data?.children ?? []}
          selectedId={lessonId}
        />
      }
    >
      <LessonEditor
        key={lessonId}
        courseId={courseId}
        lessonId={lessonId}
        courseTitle={course.data?.title}
        onChanged={() => void course.reload()}
      />
    </AppShell>
  );
}

function LessonNav({
  courseId,
  courseTitle,
  lessons,
  selectedId,
}: {
  courseId: string;
  courseTitle?: string;
  lessons: { id: string; title: string; isArchived: boolean }[];
  selectedId: string;
}) {
  const { showContent } = useShell();
  return (
    <>
      <div className="panel-header">
        <div>
          <Link to={`/teacher/courses/${courseId}`} className="back-link">
            <ArrowLeft size={16} /> Voltar ao curso
          </Link>
          <h2>{courseTitle ?? "Curso"}</h2>
        </div>
      </div>
      <div className="admin-list">
        {lessons.map((c, index) => (
          <NavLink
            key={c.id}
            to={`/teacher/courses/${courseId}/lessons/${c.id}`}
            className="admin-list__item"
            aria-current={c.id === selectedId ? "page" : undefined}
            onClick={showContent}
          >
            <span className="order-list__pos">{index + 1}</span>
            <span className="admin-list__text">
              <span className="admin-list__title">{c.title}</span>
              {c.isArchived && <StatusPill item={{ isPublished: false, isArchived: true }} />}
            </span>
          </NavLink>
        ))}
        <Link
          to={`/teacher/courses/${courseId}/lessons/new`}
          className="admin-list__item admin-list__item--new"
          aria-current={selectedId === "new" ? "page" : undefined}
          onClick={showContent}
        >
          <Plus size={18} weight="bold" /> Nova aula
        </Link>
      </div>
    </>
  );
}

function LessonEditor({
  courseId,
  lessonId,
  courseTitle,
  onChanged,
}: {
  courseId: string;
  lessonId: string;
  courseTitle?: string;
  onChanged: () => void;
}) {
  const isNew = lessonId === "new";
  const navigate = useNavigate();
  const { showList } = useShell();
  const lesson = useQuery(isNew ? null : `admin:lesson:${lessonId}`, () => adminApi.lesson.get(lessonId));

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [view, setView] = useState<View>(() => readStorage(VIEW_KEY, "split"));
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  // Erro de validação (com lista de campos) aparece no formulário; o resto vira toast
  const [error, setError] = useState<unknown>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!lesson.data) return;
    setTitle(lesson.data.title);
    setContent(lesson.data.contentMd);
  }, [lesson.data]);

  const saved = lesson.data;
  const dirty = isNew ? title.trim() !== "" || content.trim() !== "" : saved !== null && (title !== saved.title || content !== saved.contentMd);

  // Exportar (.md / PDF) pela dock também funciona no editor
  useExportable(title || undefined, content || undefined);

  // Aviso ao sair com alterações não salvas
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const changeView = (next: View) => {
    setView(next);
    writeStorage(VIEW_KEY, next);
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      toast.error(err);
      if (err instanceof ApiError && err.issues?.length) setError(err);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    void run(async () => {
      const payload = { title: cleanText(title), contentMd: cleanMarkdown(content) };
      if (isNew) {
        const created = await adminApi.lesson.create({ courseId, ...payload });
        onChanged();
        toast.success("Aula criada", { description: created.title });
        navigate(`/teacher/courses/${courseId}/lessons/${created.id}`, { replace: true });
        return;
      }
      const updated = await adminApi.lesson.update(lessonId, payload);
      lesson.setData(updated);
      onChanged();
      toast.success("Aula salva", { description: updated.title });
    });

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (content.trim() && !window.confirm("Substituir o conteúdo atual pelo arquivo importado?")) return;
    try {
      const parsed = await readMarkdownFile(file);
      setContent(parsed.content);
      if (parsed.title && (!title.trim() || isNew)) setTitle(parsed.title);
      toast.info(`Importado: ${file.name}`, { description: "Confira o preview e salve." });
      setError(null);
    } catch (err) {
      toast.error(err);
    }
  };

  // Ctrl/Cmd+S salva; Tab insere 2 espaços no editor
  const onEditorKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      const el = event.currentTarget;
      const { selectionStart: start, selectionEnd: end } = el;
      const next = `${content.slice(0, start)}  ${content.slice(end)}`;
      setContent(next);
      requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
    }
  };
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && !busy && title.trim() && content.trim()) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!isNew && lesson.loading && !saved) return <LoadingState label="Carregando a aula…" />;
  if (!isNew && isNotFoundError(lesson.error) && !saved)
    return (
      <NotFoundPage
        inline
        what={{ singular: "aula", article: "a" }}
        back={{ to: `/teacher/courses/${courseId}`, label: "Voltar para o curso" }}
      />
    );
  if (!isNew && lesson.error !== null && !saved) return <FormErrors error={lesson.error} />;

  return (
    <div className="lesson-editor">
      <button type="button" className="btn btn--ghost mobile-only" onClick={showList}>
        <ArrowLeft size={18} /> Aulas
      </button>

      <header className="lesson-editor__head">
        <div className="lesson-editor__title">
          <span className="eyebrow">
            {courseTitle ?? "Curso"} · {isNew ? "nova aula" : "aula"}
          </span>
          <input
            className="input input--title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTitle((t) => cleanText(t))}
            placeholder="Título da aula"
            aria-label="Título da aula"
            maxLength={140}
          />
        </div>

        <div className="lesson-editor__tools">
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <FileArrowUp size={18} /> Importar .md
          </button>
          <input ref={fileRef} type="file" accept=".md,.markdown,text/markdown" hidden onChange={importFile} />

          <div className="segmented" role="tablist" aria-label="Modo de visualização">
            <button type="button" role="tab" aria-selected={view === "edit"} className="segmented__item" onClick={() => changeView("edit")}>
              <PencilSimple size={16} /> Editor
            </button>
            <button type="button" role="tab" aria-selected={view === "split"} className="segmented__item desktop-only" onClick={() => changeView("split")}>
              <Columns size={16} /> Lado a lado
            </button>
            <button type="button" role="tab" aria-selected={view === "preview"} className="segmented__item" onClick={() => changeView("preview")}>
              <Eye size={16} /> Preview
            </button>
          </div>
        </div>
      </header>

      <div className="md-workspace" data-view={view}>
        <label className="md-workspace__editor">
          <span className="visually-hidden">Conteúdo em Markdown</span>
          <textarea
            className="md-textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={onEditorKey}
            spellCheck
            placeholder={"# Título\n\nEscreva em Markdown, cole o conteúdo ou importe um arquivo .md.\n\nUm link do YouTube sozinho numa linha vira vídeo."}
          />
        </label>
        <div className="md-workspace__preview scroll-area" aria-label="Pré-visualização">
          {content.trim() ? (
            <MarkdownRenderer markdown={content} />
          ) : (
            <p className="muted">O preview aparece aqui, exatamente como o aluno vai ver.</p>
          )}
        </div>
      </div>

      <FormErrors error={error} />

      <div className="form-actions">
        {saved && <StatusPill item={{ isPublished: !saved.isArchived, isArchived: saved.isArchived }} />}
        <span className="muted desktop-only">⌘/Ctrl + S</span>
        <button
          type="button"
          className="btn btn--primary"
          onClick={save}
          disabled={busy || !dirty || !title.trim() || !content.trim()}
        >
          {busy ? "Salvando…" : isNew ? "Criar aula" : "Salvar"}
        </button>
      </div>

      {saved && (
        <DangerZone
          isArchived={saved.isArchived}
          busy={busy}
          deleteWarning="Apaga a aula e o progresso dos alunos nela. Não dá para desfazer."
          onToggleArchive={() =>
            void run(async () => {
              const updated = await adminApi.lesson.update(lessonId, { isArchived: !saved.isArchived });
              lesson.setData(updated);
              onChanged();
              toast.success(updated.isArchived ? "Aula arquivada: oculta para os alunos" : "Aula restaurada");
            })
          }
          onDelete={() =>
            void run(async () => {
              await adminApi.lesson.remove(lessonId);
              onChanged();
              toast.success("Aula excluída", { description: saved.title });
              navigate(`/teacher/courses/${courseId}`, { replace: true });
            })
          }
        />
      )}
    </div>
  );
}
