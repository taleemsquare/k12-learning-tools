import { defineConfig } from "vite";
import { workspaceAliases } from "../../vitest.config.js";

// GitHub Pages serves the site from /k12-learning-tools/ unless PAGES_BASE says otherwise.
export default defineConfig({
  base: process.env.PAGES_BASE ?? "/k12-learning-tools/",
  resolve: { alias: workspaceAliases },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    rollupOptions: { input: { index: "index.html", embed: "embed.html" } },
  },
});
