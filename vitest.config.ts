import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const pkg = (name: string) =>
  fileURLToPath(new URL(`./packages/${name}/src/index.ts`, import.meta.url));

const file = (name: string, path: string) =>
  fileURLToPath(new URL(`./packages/${name}/src/${path}`, import.meta.url));

/** Workspace packages resolve to their TypeScript sources, so tests need no build. */
export const workspaceAliases = [
  {
    find: /^@taleemsquare\/worksheet-generator\/pdf$/,
    replacement: file("worksheet-generator", "render-pdf.ts"),
  },
  {
    find: /^@taleemsquare\/report-generator\/pdf$/,
    replacement: file("report-generator", "pdf.ts"),
  },
  {
    find: /^@taleemsquare\/assessment\/next-steps$/,
    replacement: file("assessment", "next-steps.ts"),
  },
  ...[
    "math-engine",
    "worksheet-generator",
    "curriculum",
    "english-tools",
    "assessment",
    "report-generator",
    "widgets",
    "react",
    "mcp-server",
  ].map((name) => ({
    find: new RegExp(`^@taleemsquare/${name}$`),
    replacement: pkg(name),
  })),
];

export default defineConfig({
  resolve: { alias: workspaceAliases },
  test: {
    include: ["packages/*/test/**/*.test.ts"],
    environment: "node",
    reporters: ["default"],
  },
});
