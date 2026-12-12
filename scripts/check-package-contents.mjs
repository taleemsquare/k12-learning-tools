// Lists exactly what each package would publish (npm pack --dry-run) and fails on anything unexpected:
// source maps of private code, tests, env files, or files outside dist/, data/ and the docs.
import { execSync } from "node:child_process";
import { readdirSync } from "node:fs";

const allowed =
  /^(package\.json|README\.md|LICENSE|LICENSE-CONTENT|server\.json|dist\/.+\.(js|d\.ts)|data\/curriculum\.json)$/;
let bad = 0;
for (const name of readdirSync("packages")) {
  const out = execSync("npm pack --dry-run --json --ignore-scripts", {
    cwd: `packages/${name}`,
    encoding: "utf8",
  });
  const [info] = JSON.parse(out);
  const unexpected = info.files.map((f) => f.path).filter((p) => !allowed.test(p));
  console.log(
    `${info.name}@${info.version}: ${info.files.length} files, ${(info.unpackedSize / 1024).toFixed(0)} KB`,
  );
  for (const p of unexpected) {
    console.error(`  unexpected file: ${p}`);
    bad++;
  }
  if (!info.files.some((f) => f.path === "LICENSE")) {
    console.error(`  missing LICENSE`);
    bad++;
  }
}
process.exit(bad ? 1 : 0);
