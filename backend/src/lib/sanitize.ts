import { z } from "zod";

// ---------------------------------------------------------------------
// Sanitização de entrada (defesa em profundidade contra XSS/lixo).
// O front também limpa, mas a API nunca confia nele.
// ---------------------------------------------------------------------

// Caracteres de controle (exceto \t e \n), "zero-width" e BOM
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‍﻿]/g;
// Blocos perigosos inteiros (com conteúdo): <script>…</script>, <style>…</style> etc.
const DANGEROUS_BLOCKS = /<\s*(script|style|iframe|object|embed|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
// Qualquer tag HTML restante
const HTML_TAGS = /<\/?[a-z!][^>]*>/gi;
// Esquemas perigosos que poderiam virar link
const DANGEROUS_SCHEMES = /\b(?:javascript|vbscript|data)\s*:/gi;

/** Texto simples de uma linha (nomes, títulos): sem HTML, sem controle, espaços normalizados. */
export function cleanPlainText(value: string): string {
  return value
    .normalize("NFC")
    .replace(CONTROL_CHARS, "")
    .replace(DANGEROUS_BLOCKS, "")
    .replace(HTML_TAGS, "")
    .replace(DANGEROUS_SCHEMES, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Texto de várias linhas (descrições): igual ao acima, mas preserva quebras de linha. */
export function cleanMultilineText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(DANGEROUS_BLOCKS, "")
    .replace(HTML_TAGS, "")
    .replace(DANGEROUS_SCHEMES, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Markdown: guardado como texto puro (TEXT). Aqui só removemos lixo e
 * blocos <script>/<iframe> etc. O resto do HTML embutido fica no texto,
 * mas NUNCA é renderizado como HTML: o front usa react-markdown sem
 * rehype-raw + rehype-sanitize.
 */
export function cleanMarkdown(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(DANGEROUS_BLOCKS, "")
    .trim();
}

// ---- Schemas Zod prontos ------------------------------------------------

type Bounds = { min?: number; max: number; label: string };

export const plainText = ({ min = 1, max, label }: Bounds) =>
  z
    .string({ error: `${label} é obrigatório` })
    .transform(cleanPlainText)
    .pipe(
      z
        .string()
        .min(min, min <= 1 ? `${label} é obrigatório` : `${label} precisa ter pelo menos ${min} caracteres`)
        .max(max, `${label} pode ter no máximo ${max} caracteres`),
    );

export const multilineText = ({ max, label }: Omit<Bounds, "min">) =>
  z
    .string()
    .transform(cleanMultilineText)
    .pipe(z.string().max(max, `${label} pode ter no máximo ${max} caracteres`));

export const markdownText = ({ max = 200_000 }: { max?: number } = {}) =>
  z
    .string({ error: "Conteúdo é obrigatório" })
    .transform(cleanMarkdown)
    .pipe(z.string().min(1, "Conteúdo é obrigatório").max(max, "Conteúdo muito longo"));

export const emailField = z
  .string({ error: "E-mail é obrigatório" })
  .transform((value) => value.replace(CONTROL_CHARS, "").trim().toLowerCase())
  .pipe(z.email("E-mail inválido").max(254, "E-mail muito longo"));
