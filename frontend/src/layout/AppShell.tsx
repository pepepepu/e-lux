import { Rows, SidebarSimple } from "@phosphor-icons/react";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../auth/useAuth";
import { IconButton } from "../components/IconButton";
import { DESKTOP_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { dur, gsap, useGSAP } from "../lib/motion";
import { Dock } from "./Dock";
import { useExportContext } from "./ExportContext";
import { MobileNav } from "./MobileNav";
import { Pomodoro } from "./Pomodoro";
import { Sidebar } from "./Sidebar";
import { useStudyModes } from "./StudyModesContext";

const SIDEBAR_W = 248;
const LIST_W = 384;

type MobilePane = "list" | "content";

type ShellContextValue = {
  hasList: boolean;
  mobilePane: MobilePane;
  /** No mobile: mostra a lista/trilha. */
  showList: () => void;
  /** No mobile: mostra o conteúdo (ex.: depois de escolher um curso). */
  showContent: () => void;
  /** Área fixa no rodapé do painel de conteúdo (fora da rolagem). */
  footerSlot: HTMLElement | null;
};

const ShellContext = createContext<ShellContextValue>({
  hasList: false,
  mobilePane: "content",
  showList: () => {},
  showContent: () => {},
  footerSlot: null,
});

export const useShell = () => useContext(ShellContext);

type Props = {
  /** Coluna central (trilha, lista de cursos/aulas). Opcional. */
  list?: ReactNode;
  /** Painel principal (leitura / visão geral). */
  children: ReactNode;
  /** Painel inicial no mobile quando existe lista. */
  initialMobilePane?: MobilePane;
  /**
   * "panel" (padrão): a coluna inteira rola.
   * "content": a coluna não rola; o conteúdo controla (cabeçalho fixo + lista rolável).
   */
  listScroll?: "panel" | "content";
};

/**
 * Layout em 100dvh com 3 painéis: Sidebar · Lista · Conteúdo.
 * - Desktop: sidebar e lista recolhem com animação de largura (GSAP).
 * - Modo Foco: esconde os dois e deixa só o conteúdo.
 * - Mobile: barra inferior no lugar da sidebar; lista e conteúdo se alternam.
 */
export function AppShell({ list, children, initialMobilePane = "list", listScroll = "panel" }: Props) {
  const { sidebarOpen, listOpen, focus, toggleSidebar, toggleList, pomodoroOpen, closePomodoro, exitFocus } =
    useStudyModes();
  const { user } = useAuth();
  const { exportable } = useExportContext();

  // Modos de estudo (foco, pomodoro, exportar, imprimir) são do ALUNO e só
  // aparecem com uma aula aberta (a aula registra o conteúdo exportável).
  const isStudent = user?.role === "STUDENT";
  const showDock = isStudent && exportable !== null;

  // Saiu da aula com o Modo Foco ligado: desliga (a dock some junto)
  useEffect(() => {
    if (focus && !showDock) exitFocus();
  }, [focus, showDock, exitFocus]);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const hasList = list !== undefined && list !== null;

  const sidebarVisible = sidebarOpen && !focus;
  const listVisible = hasList && listOpen && !focus;

  const [mobilePane, setMobilePane] = useState<MobilePane>(hasList ? initialMobilePane : "content");
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);

  const shellRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const firstRun = useRef(true);

  // Anima largura + opacidade dos painéis. Na 1ª execução aplica sem animar
  // (useGSAP roda antes da pintura, então não há "pulo" visual).
  useGSAP(
    () => {
      const panels: [HTMLElement | null, boolean, number][] = [
        [sidebarRef.current, sidebarVisible, SIDEBAR_W],
        [listRef.current, listVisible, LIST_W],
      ];

      if (!isDesktop) {
        // No mobile o CSS manda: limpa estilos inline deixados pelo GSAP.
        panels.forEach(([el]) => el && gsap.set(el, { clearProps: "width,opacity,visibility" }));
        firstRun.current = true;
        return;
      }

      const duration = firstRun.current ? 0 : dur(0.5);
      firstRun.current = false;

      panels.forEach(([el, visible, width]) => {
        if (!el) return;
        gsap.to(el, {
          width: visible ? width : 0,
          autoAlpha: visible ? 1 : 0,
          duration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
      });
    },
    { dependencies: [sidebarVisible, listVisible, isDesktop], scope: shellRef },
  );

  const shellValue = useMemo<ShellContextValue>(
    () => ({
      hasList,
      mobilePane,
      showList: () => setMobilePane("list"),
      showContent: () => setMobilePane("content"),
      footerSlot,
    }),
    [hasList, mobilePane, footerSlot],
  );

  return (
    <ShellContext.Provider value={shellValue}>
      <div
        ref={shellRef}
        className="shell"
        data-focus={focus}
        data-pane={mobilePane}
        data-has-list={hasList}
      >
        <aside ref={sidebarRef} className="shell__sidebar" aria-hidden={!sidebarVisible}>
          <Sidebar />
        </aside>

        {hasList && (
          <section ref={listRef} className="shell__list" aria-label="Trilha" aria-hidden={isDesktop && !listVisible}>
            <div
              className={
                listScroll === "content" ? "shell__list-inner shell__list-inner--fixed" : "shell__list-inner scroll-area"
              }
            >
              {list}
            </div>
          </section>
        )}

        <main className="shell__main">
          {!focus && (
            <div className="shell__toggles no-print">
              <IconButton
                glass
                label={sidebarVisible ? "Recolher menu" : "Mostrar menu"}
                active={!sidebarVisible}
                onClick={toggleSidebar}
              >
                <SidebarSimple size={20} />
              </IconButton>
              {hasList && (
                <IconButton
                  glass
                  label={listVisible ? "Recolher trilha" : "Mostrar trilha"}
                  active={!listVisible}
                  onClick={toggleList}
                >
                  <Rows size={20} />
                </IconButton>
              )}
            </div>
          )}
          <div className="shell__main-scroll scroll-area" id="conteudo">
            {children}
          </div>
          {/* Rodapé fixo do conteúdo (ex.: ações do editor), fora da rolagem */}
          <div ref={setFooterSlot} className="shell__footer-slot no-print" />
        </main>

        {showDock && <Dock />}
        {/* O Pomodoro, se já estiver rodando, continua visível fora da aula */}
        {isStudent && pomodoroOpen && <Pomodoro onClose={closePomodoro} />}
        <MobileNav />
      </div>
    </ShellContext.Provider>
  );
}
