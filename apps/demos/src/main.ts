import "@fontsource-variable/reddit-sans";
import "@fontsource-variable/jetbrains-mono";
import "./site.css";
import { WIDGETS } from "@taleemsquare/widgets";

const CDN =
  "https://cdn.jsdelivr.net/npm/@taleemsquare/widgets@0.2/dist/cdn/taleemsquare-widgets.js";

/** Default attributes used in the playground and the copied snippet. */
const EXAMPLES: Record<string, string> = {
  "ts-math-practice": ' topic="add-unlike-fractions" count="5"',
  "ts-daily-challenge": ' grade="5"',
  "ts-reading-quiz": ' passage="how-bees-help-plants"',
  "ts-english-practice": ' activity="spelling" variant="en-GB"',
  "ts-readiness-checker": ' grade="4"',
  "ts-grade-check": ' grade="5" subject="math" country="US"',
  "ts-match-game": ' set="fractions"',
  "ts-multiplication-practice": ' tables="6,7,8"',
};

const list = document.getElementById("widget-list");
const preview = document.getElementById("widget-preview");
const code = document.getElementById("widget-code");
const copy = document.getElementById("copy-code") as HTMLButtonElement | null;

/**
 * The demo site turns on the optional tutoring link for the parent tools, tagged as the GitHub demo.
 * The copyable embed code does NOT include it: embedders opt in themselves.
 */
const TUTORING_TOOLS = new Set(["ts-readiness-checker", "ts-support-checker", "ts-grade-check"]);
function demoAttrs(tag: string): string {
  return TUTORING_TOOLS.has(tag)
    ? ` tutoring-help="on" utm-source="github" utm-campaign="opensource_education" utm-content="demo_${tag.replace(/^ts-/, "").replace(/-/g, "_")}"`
    : "";
}

function snippet(tag: string): string {
  return `<script type="module" src="${CDN}"></script>\n<${tag}${EXAMPLES[tag] ?? ""}></${tag}>`;
}

function show(tag: string): void {
  if (!preview || !code || !list) return;
  preview.innerHTML = `<${tag}${EXAMPLES[tag] ?? ""}${demoAttrs(tag)}></${tag}>`;
  code.textContent = snippet(tag);
  for (const b of list.querySelectorAll("button"))
    b.setAttribute("aria-pressed", b.dataset.tag === tag ? "true" : "false");
}

if (list) {
  list.innerHTML = WIDGETS.map(
    (w) =>
      `<li><button type="button" class="btn btn--secondary" data-tag="${w.tag}" title="${w.description}" aria-pressed="false">${w.name}</button></li>`,
  ).join("");
  list.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (b?.dataset.tag) show(b.dataset.tag);
  });
  show(WIDGETS[4].tag);
}

copy?.addEventListener("click", async () => {
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code.textContent ?? "");
    copy.textContent = "Copied";
  } catch {
    copy.textContent = "Select the code and copy it";
  }
  setTimeout(() => (copy.textContent = "Copy the embed code"), 2000);
});
