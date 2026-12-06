import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

const YOUTUBE_RE =
  /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/;

export const youtubeId = (url: string) => YOUTUBE_RE.exec(url)?.[1] ?? null;

function YouTubeEmbed({ id, url }: { id: string; url: string }) {
  return (
    <>
      <div className="video-embed">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title="Vídeo do YouTube"
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <p className="video-embed__print">Vídeo: {url}</p>
    </>
  );
}

type HastChild = { type: string; tagName?: string; properties?: { href?: unknown }; value?: string };

// Um parágrafo que contém SÓ um link do YouTube vira player embutido.
// Links do YouTube no meio do texto continuam sendo links normais.
function standaloneYouTube(node: unknown): { id: string; url: string } | null {
  const children = ((node as { children?: HastChild[] } | undefined)?.children ?? []).filter(
    (child) => !(child.type === "text" && !child.value?.trim()),
  );
  const only = children[0];
  if (children.length !== 1 || only?.tagName !== "a") return null;
  const href = typeof only.properties?.href === "string" ? only.properties.href : "";
  const id = youtubeId(href);
  return id ? { id, url: href } : null;
}

const components: Components = {
  p({ node, children, ...props }) {
    const video = standaloneYouTube(node);
    if (video) return <YouTubeEmbed {...video} />;
    return <p {...props}>{children}</p>;
  },
  a({ node: _node, href = "", children, ...props }) {
    const external = /^https?:\/\//.test(href);
    return (
      <a href={href} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  img({ node: _node, alt = "", ...props }) {
    return <img alt={alt} loading="lazy" decoding="async" {...props} />;
  },
};

/**
 * Renderiza o Markdown de uma aula.
 * - GFM (tabelas, checklists, ~~riscado~~, autolinks)
 * - Realce de sintaxe nos blocos de código
 * - Links do YouTube sozinhos numa linha viram vídeo
 * Segurança: HTML cru no Markdown NÃO vira HTML (sem rehype-raw) e a árvore
 * final passa pelo rehype-sanitize (esquema do GitHub): sem scripts, eventos
 * on*, javascript: em links etc.
 */
export function MarkdownRenderer({ markdown }: { markdown: string }) {
  return (
    <article className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // Ordem importa: primeiro sanitiza (remove o que for perigoso),
        // depois o highlight adiciona as classes de cor (seguras).
        rehypePlugins={[rehypeSanitize, [rehypeHighlight, { detect: true }]]}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  );
}
