// Writes the topic and passage tables into the package READMEs from the built packages,
// so the docs always match the code. `node scripts/write-docs-tables.mjs --check` fails if they are stale.
import { readFileSync, writeFileSync } from "node:fs";
import { ENGLISH_ACTIVITIES, PASSAGES, wordCount } from "../packages/english-tools/dist/index.js";
import { TOPICS } from "../packages/math-engine/dist/index.js";

const grade = (g) => (g === 0 ? "K" : String(g));
const band = ([a, b]) => (a === b ? grade(a) : `${grade(a)}–${grade(b)}`);
const tables = {
  "packages/math-engine/README.md": {
    TOPICS: [
      "| ID | Topic | US grades | Strand |",
      "| --- | --- | --- | --- |",
      ...TOPICS.map((t) => `| \`${t.id}\` | ${t.title} | ${band(t.grades)} | ${t.strand} |`),
    ].join("\n"),
  },
  "packages/english-tools/README.md": {
    PASSAGES: [
      "| ID | Title | Type | Grades | Words |",
      "| --- | --- | --- | --- | --- |",
      ...PASSAGES.map(
        (p) =>
          `| \`${p.id}\` | ${p.title} | ${p.genre} | ${band(p.grades)} | ${wordCount(p.text)} |`,
      ),
    ].join("\n"),
    ACTIVITIES: [
      "| ID | Activity | Skill | Grades |",
      "| --- | --- | --- | --- |",
      ...ENGLISH_ACTIVITIES.map(
        (a) => `| \`${a.id}\` | ${a.title} | ${a.skill} | ${band(a.grades)} |`,
      ),
    ].join("\n"),
  },
};

const check = process.argv.includes("--check");
let stale = false;
for (const [file, blocks] of Object.entries(tables)) {
  let text = readFileSync(file, "utf8");
  const before = text;
  for (const [name, table] of Object.entries(blocks)) {
    const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
    if (!re.test(text)) throw new Error(`${file} has no ${name} markers`);
    text = text.replace(re, `$1\n${table}\n$2`);
  }
  if (text !== before) {
    stale = true;
    if (!check) writeFileSync(file, text);
  }
}
if (check && stale) {
  console.error("README tables are out of date. Run: node scripts/write-docs-tables.mjs");
  process.exit(1);
}
console.log(check ? "README tables are up to date" : "README tables written");
