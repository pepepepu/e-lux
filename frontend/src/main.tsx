import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import App from "./App";
import { RouteErrorBoundary } from "./components/ErrorBoundary";
import { AuthProvider } from "./auth/AuthContext";
import { SessionScope } from "./auth/SessionScope";
import { ExportProvider } from "./layout/ExportContext";
import { StudyModesProvider } from "./layout/StudyModesContext";
import "./lib/motion"; // registra o plugin useGSAP
import { ThemeProvider } from "./theme/ThemeContext";
import { ToastProvider } from "./toast/ToastContext";

import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/components.css";
import "./styles/markdown.css";
import "./styles/print.css";

// O app usa HashRouter: toda rota vive depois do "#" (ex.: /#/courses).
// Um endereço digitado sem o "#" (ex.: e-lux.app/courses ou /qualquer-coisa)
// é convertido para a rota equivalente; se ela não existir, cai no 404.
if (window.location.protocol.startsWith("http")) {
  const { pathname, search, hash } = window.location;
  if (pathname !== "/" && pathname !== "/index.html") {
    window.history.replaceState(null, "", `/${hash || `#${pathname}${search}`}`);
  }
}

// Ordem dos providers:
// - Tema e Toasts ficam FORA da sessão (sobrevivem ao logout: o aviso
//   "Você saiu da conta" precisa aparecer depois da limpeza).
// - SessionScope remonta tudo o que é da sessão a cada login/logout.
// HashRouter: funciona igual no navegador, em hosts estáticos e no app desktop.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <HashRouter>
          {/* Se algo quebrar, mostra a tela de fallback em vez de uma página em branco */}
          <RouteErrorBoundary>
            <AuthProvider>
              <SessionScope>
                <StudyModesProvider>
                  <ExportProvider>
                    <App />
                  </ExportProvider>
                </StudyModesProvider>
              </SessionScope>
            </AuthProvider>
          </RouteErrorBoundary>
        </HashRouter>
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
);
