import { cleanMarkdown, cleanText } from "./sanitize";

export const MAX_MD_BYTES = 1024 * 1024; // 1 MB

export type ImportedMarkdown = { title: string | null; content: string };

/**
 * Lê um .md no navegador (FileReader) e extrai o título:
 * 1º do frontmatter (`title: ...`), senão do primeiro `# Título`.
 * O frontmatter é removido do conteúdo salvo.
 */
export function readMarkdownFile(file: File): Promise<ImportedMarkdown> {
  return new Promise((resolve, reject) => {
    if (!/\.(md|markdown|mdx?|txt)$/i.test(file.name)) {
      reject(new Error("Escolha um arquivo .md"));
      return;
    }
    if (file.size > MAX_MD_BYTES) {
      reject(new Error("Arquivo muito grande (máximo 1 MB)"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo"));
    reader.onload = () => resolve(parseMarkdown(String(reader.result ?? "")));
    reader.readAsText(file, "utf-8");
  });
}

export function parseMarkdown(raw: string): ImportedMarkdown {
  let content = cleanMarkdown(raw).replace(/^﻿/, "");
  let title: string | null = null;

  const frontmatter = /^---\n([\s\S]*?)\n---\n?/.exec(content);
  if (frontmatter) {
    const titleLine = /^title\s*:\s*(.+)$/im.exec(frontmatter[1] ?? "");
    if (titleLine?.[1]) title = cleanText(titleLine[1].replace(/^["']|["']$/g, ""));
    content = content.slice(frontmatter[0].length);
  }

  if (!title) {
    const heading = /^#\s+(.+)$/m.exec(content);
    if (heading?.[1]) title = cleanText(heading[1].replace(/[#*_`]/g, ""));
  }

  return { title: title || null, content: content.trim() + "\n" };
}
