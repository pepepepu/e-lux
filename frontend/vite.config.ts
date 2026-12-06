import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // base relativa facilita empacotar para desktop (Tauri/Electron) no futuro
  base: "./",
});
