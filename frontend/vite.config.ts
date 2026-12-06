import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { port: 5173 },
  // Web: base absoluta. Assim um endereço errado (ex.: /cursos/abc) ainda
  // carrega o app (os arquivos vêm de /assets, não de /cursos/abc/assets) e
  // mostra a tela de 404. Para empacotar no desktop (Tauri/Electron), use
  // `vite build --mode desktop`, que volta para a base relativa.
  base: mode === "desktop" ? "./" : "/",
}));
