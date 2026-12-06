import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { readStorage, writeStorage } from "../lib/storage";

type Panels = { sidebarOpen: boolean; listOpen: boolean };

type StudyModesValue = Panels & {
  /** Modo Foco: esconde sidebar, lista e elementos secundários. */
  focus: boolean;
  pomodoroOpen: boolean;
  toggleSidebar: () => void;
  toggleList: () => void;
  toggleFocus: () => void;
  exitFocus: () => void;
  togglePomodoro: () => void;
  closePomodoro: () => void;
};

const PANELS_KEY = "elux:panels";

const StudyModesContext = createContext<StudyModesValue | null>(null);

export function StudyModesProvider({ children }: { children: ReactNode }) {
  const [panels, setPanels] = useState<Panels>(() =>
    readStorage(PANELS_KEY, { sidebarOpen: true, listOpen: true }),
  );
  const [focus, setFocus] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);

  useEffect(() => writeStorage(PANELS_KEY, panels), [panels]);

  // Mexer num painel durante o Modo Foco sai do foco e mostra o painel.
  const toggleSidebar = useCallback(() => {
    if (focus) {
      setFocus(false);
      setPanels((p) => ({ ...p, sidebarOpen: true }));
      return;
    }
    setPanels((p) => ({ ...p, sidebarOpen: !p.sidebarOpen }));
  }, [focus]);

  const toggleList = useCallback(() => {
    if (focus) {
      setFocus(false);
      setPanels((p) => ({ ...p, listOpen: true }));
      return;
    }
    setPanels((p) => ({ ...p, listOpen: !p.listOpen }));
  }, [focus]);

  const toggleFocus = useCallback(() => setFocus((f) => !f), []);
  const exitFocus = useCallback(() => setFocus(false), []);
  const togglePomodoro = useCallback(() => setPomodoroOpen((o) => !o), []);
  const closePomodoro = useCallback(() => setPomodoroOpen(false), []);

  // Esc sai do Modo Foco
  useEffect(() => {
    if (!focus) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFocus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const value = useMemo(
    () => ({
      ...panels,
      focus,
      pomodoroOpen,
      toggleSidebar,
      toggleList,
      toggleFocus,
      exitFocus,
      togglePomodoro,
      closePomodoro,
    }),
    [panels, focus, pomodoroOpen, toggleSidebar, toggleList, toggleFocus, exitFocus, togglePomodoro, closePomodoro],
  );

  return <StudyModesContext.Provider value={value}>{children}</StudyModesContext.Provider>;
}

export function useStudyModes() {
  const context = useContext(StudyModesContext);
  if (!context) throw new Error("useStudyModes precisa estar dentro de <StudyModesProvider>");
  return context;
}
