// Checks every relative link and image in the Markdown files points at a file that exists.
// With --external it also checks https links (used in the scheduled CI job, not on every pull request).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const external = process.argv.includes("--external");
const skip = new Set(["node_modules", "dist", ".git", ".taste-skill", "coverage"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".md")) files.push(p);
  }
})(root);

let broken = 0;
const urls = new Set();
for (const file of files) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
  for (const m of text.matchAll(/\]\(([^)\s]+)\)|<(?:a|img)[^>]+(?:href|src)="([^"]+)"/g)) {
    const target = (m[1] ?? m[2] ?? "").trim();
    if (!target || target.startsWith("#") || target.startsWith("mailto:")) continue;
    if (/^https?:\/\//.test(target)) {
      urls.add(target);
      continue;
    }
    const path = join(dirname(file), target.split("#")[0].split("?")[0]);
    if (!existsSync(path)) {
      console.error(`broken: ${relative(root, file)} -> ${target}`);
      broken++;
    }
  }
}
if (external) {
  for (const url of urls) {
    if (
      /github\.com\/taleemsquare\/k12-learning-tools\/(issues\/new|security\/advisories\/new)|shields\.io|actions\/workflows/.test(
        url,
      )
    )
      continue;
    try {
      const res = await fetch(url, {
        method: "HEAD",
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
      });
      if (res.status >= 400 && res.status !== 405 && res.status !== 403) {
        console.error(`broken (${res.status}): ${url}`);
        broken++;
      }
    } catch (err) {
      console.error(`unreachable: ${url} (${err.message})`);
      broken++;
    }
  }
}
console.log(
  `${files.length} Markdown files, ${broken} broken link(s)${external ? `, ${urls.size} external checked` : ""}`,
);
process.exit(broken ? 1 : 0);
