import { Export, FileMd, FilePdf, Moon, Printer, Sun, Target, Timer } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "../components/IconButton";
import { dur, gsap, useGSAP } from "../lib/motion";
import { useTheme } from "../theme/ThemeContext";
import { useToast } from "../toast/ToastContext";
import { downloadMarkdown, useExportContext } from "./ExportContext";
import { useStudyModes } from "./StudyModesContext";

// Dock flutuante com os modos de estudo: Foco, Pomodoro, Exportar, Imprimir e Tema.
export function Dock() {
  const { focus, toggleFocus, pomodoroOpen, togglePomodoro } = useStudyModes();
  const { theme, toggleTheme } = useTheme();
  const { exportable } = useExportContext();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fecha o menu de exportação ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!exportRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useGSAP(
    () => {
      if (menuOpen && menuRef.current) {
        gsap.from(menuRef.current, { y: 8, autoAlpha: 0, scale: 0.97, duration: dur(0.25), ease: "power2.out" });
      }
    },
    { dependencies: [menuOpen] },
  );

  // "Salvar como PDF" usa a folha de impressão: o navegador oferece salvar em PDF.
  const print = () => {
    setMenuOpen(false);
    window.print();
  };

  return (
    <div className="dock glass no-print" role="toolbar" aria-label="Modos de estudo">
      <IconButton label={focus ? "Sair do modo foco (Esc)" : "Modo foco"} active={focus} onClick={toggleFocus}>
        <Target size={20} weight={focus ? "duotone" : "regular"} />
      </IconButton>

      <IconButton label="Pomodoro" active={pomodoroOpen} onClick={togglePomodoro}>
        <Timer size={20} weight={pomodoroOpen ? "duotone" : "regular"} />
      </IconButton>

      <div className="dock__export" ref={exportRef}>
        <IconButton
          label={exportable ? "Exportar aula" : "Abra uma aula para exportar"}
          disabled={!exportable}
          active={menuOpen}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Export size={20} />
        </IconButton>
        {menuOpen && exportable && (
          <div className="dock__menu glass" role="menu" ref={menuRef}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                downloadMarkdown(exportable);
                setMenuOpen(false);
                toast.success("Arquivo .md baixado", { description: exportable.title });
              }}
            >
              <FileMd size={20} weight="duotone" /> Baixar arquivo .md
            </button>
            <button type="button" role="menuitem" onClick={print}>
              <FilePdf size={20} weight="duotone" /> Salvar como PDF
            </button>
          </div>
        )}
      </div>

      <IconButton label="Imprimir" onClick={() => window.print()}>
        <Printer size={20} />
      </IconButton>

      <span className="dock__divider" aria-hidden="true" />

      <IconButton label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"} onClick={toggleTheme}>
        {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
      </IconButton>
    </div>
  );
}
