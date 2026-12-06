import { MagnifyingGlass } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { cleanText } from "../lib/sanitize";

/** Campo de busca global na sidebar. Atalho: tecla "/". */
export function SidebarSearch() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable='true']");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = cleanText(value);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  return (
    <form className="sidebar-search" role="search" onSubmit={submit}>
      <MagnifyingGlass size={18} className="sidebar-search__icon" aria-hidden="true" />
      <input
        ref={inputRef}
        className="input sidebar-search__input"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar…"
        aria-label="Buscar em formações, módulos e cursos"
        maxLength={120}
      />
      <kbd className="sidebar-search__kbd" aria-hidden="true">
        /
      </kbd>
    </form>
  );
}
