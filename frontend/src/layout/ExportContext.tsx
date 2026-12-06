import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** O que pode ser exportado na tela atual (ex.: a aula aberta). */
export type Exportable = { title: string; markdown: string };

type ExportContextValue = {
  exportable: Exportable | null;
  setExportable: (value: Exportable | null) => void;
};

const ExportContext = createContext<ExportContextValue | null>(null);

export function ExportProvider({ children }: { children: ReactNode }) {
  const [exportable, setExportable] = useState<Exportable | null>(null);
  const value = useMemo(() => ({ exportable, setExportable }), [exportable]);
  return <ExportContext.Provider value={value}>{children}</ExportContext.Provider>;
}

export function useExportContext() {
  const context = useContext(ExportContext);
  if (!context) throw new Error("useExportContext precisa estar dentro de <ExportProvider>");
  return context;
}

/** A página registra o conteúdo exportável enquanto estiver montada. */
export function useExportable(title: string | undefined, markdown: string | undefined) {
  const { setExportable } = useExportContext();

  useEffect(() => {
    if (!title || markdown === undefined) {
      setExportable(null);
      return;
    }
    setExportable({ title, markdown });
    return () => setExportable(null);
  }, [title, markdown, setExportable]);
}

/** Baixa o conteúdo como arquivo .md limpo. */
export function downloadMarkdown({ title, markdown }: Exportable) {
  const body = /^#\s/m.test(markdown.trimStart().split("\n")[0] ?? "")
    ? markdown
    : `# ${title}\n\n${markdown}`;
  const blob = new Blob([body.trimEnd() + "\n"], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(title) || "aula"}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
