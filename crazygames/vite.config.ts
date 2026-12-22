import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // CrazyGames serves the game from a sub-folder, so every path has to be relative.
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "../src") } },
  server: { fs: { allow: [".."] } },
  build: { target: "es2022", modulePreload: { polyfill: false } },
});
