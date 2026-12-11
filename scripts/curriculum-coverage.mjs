// Writes docs/curriculum-coverage.md: how many topics each grade level has, in each school system.
import { writeFileSync } from "node:fs";
import {
  DATASET_VERSION,
  SYSTEMS,
  TOPIC_MAP,
  topicsForGradeLevel,
} from "../packages/curriculum/dist/index.js";

const lines = [
  "# Curriculum coverage",
  "",
  `Generated from \`@taleemsquare/curriculum\` ${DATASET_VERSION} by \`pnpm coverage:curriculum\`. ${TOPIC_MAP.length} topics in total (${TOPIC_MAP.filter((t) => t.subject === "math").length} math, ${TOPIC_MAP.filter((t) => t.subject === "english").length} English).`,
  "",
  "Non-US rows are matched by typical age (see curriculum-sources.md).",
  "",
];
for (const sys of Object.values(SYSTEMS)) {
  lines.push(
    `## ${sys.name}`,
    "",
    "| Grade | Math topics | English topics |",
    "| --- | --- | --- |",
  );
  for (const g of sys.grades) {
    if (g.usGradeByAge < 0) {
      lines.push(`| ${g.label} | – (before Kindergarten age) | – |`);
      continue;
    }
    lines.push(
      `| ${g.label} | ${topicsForGradeLevel(sys.id, g.code, "math").length} | ${topicsForGradeLevel(sys.id, g.code, "english").length} |`,
    );
  }
  lines.push("");
}
writeFileSync(new URL("../docs/curriculum-coverage.md", import.meta.url), lines.join("\n"));
console.log("docs/curriculum-coverage.md written");
