// Self-contained ES module bundle for <script type="module"> use from a CDN.
// The PDF library is split into its own chunk and only loads when a PDF is requested.
import { defineConfig } from "vite";
import { workspaceAliases } from "../../vitest.config.js";

export default defineConfig({
  resolve: { alias: workspaceAliases },
  build: {
    outDir: "dist/cdn",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "taleemsquare-widgets.js" },
    rollupOptions: { output: { chunkFileNames: "chunks/[name]-[hash].js" } },
  },
});
