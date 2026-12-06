// Sanitização no front (primeira barreira; a API valida de novo com Zod).

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‍﻿]/g;
const DANGEROUS_BLOCKS = /<\s*(script|style|iframe|object|embed|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const HTML_TAGS = /<\/?[a-z!][^>]*>/gi;
const DANGEROUS_SCHEMES = /\b(?:javascript|vbscript|data)\s*:/gi;

/** Texto de uma linha (nome, título): sem HTML/scripts, espaços normalizados. */
export function cleanText(value: string): string {
  return value
    .normalize("NFC")
    .replace(CONTROL_CHARS, "")
    .replace(DANGEROUS_BLOCKS, "")
    .replace(HTML_TAGS, "")
    .replace(DANGEROUS_SCHEMES, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** E-mail: sem espaços nem caracteres de controle, em minúsculas. */
export function cleanEmail(value: string): string {
  return value.replace(CONTROL_CHARS, "").replace(/\s+/g, "").toLowerCase();
}

/** Markdown: normaliza quebras e remove blocos <script>/<iframe>. O resto é tratado na renderização. */
export function cleanMarkdown(value: string): string {
  return value.normalize("NFC").replace(/\r\n?/g, "\n").replace(CONTROL_CHARS, "").replace(DANGEROUS_BLOCKS, "");
}

/**
 * Normalização para busca: ignora maiúsculas, acentos, espaços, barras e
 * pontuação. "UI/UX", "ui ux" e "UIUX" viram "uiux".
 */
export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
