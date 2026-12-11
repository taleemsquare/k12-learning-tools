// Copies the licence files into each package so they are published with it.
import { copyFileSync, readdirSync } from "node:fs";

const contentPackages = new Set(["english-tools", "curriculum", "math-engine"]);
for (const name of readdirSync("packages")) {
  copyFileSync("LICENSE", `packages/${name}/LICENSE`);
  if (contentPackages.has(name))
    copyFileSync("LICENSE-CONTENT", `packages/${name}/LICENSE-CONTENT`);
}
console.log("licences copied");
