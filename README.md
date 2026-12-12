<p align="center">
  <a href="https://taleemsquare.com/?utm_source=github&utm_medium=referral&utm_campaign=opensource_education&utm_content=readme_logo"><img src="apps/demos/public/brand/logo-192.png" width="96" height="96" alt="TaleemSquare logo"></a>
</p>

<h1 align="center">K-12 Learning Tools</h1>

<p align="center">
  Open-source math and reading tools for Kindergarten to Grade 12: a worksheet generator, calculators that show every step,
  reading quizzes, skills checks, a curriculum map and embeddable widgets.
</p>

<p align="center">
  <a href="https://github.com/taleemsquare/k12-learning-tools/actions/workflows/ci.yml"><img src="https://github.com/taleemsquare/k12-learning-tools/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-2563eb" alt="Code licence: MIT"></a>
  <a href="LICENSE-CONTENT"><img src="https://img.shields.io/badge/content-CC%20BY%204.0-132a46" alt="Content licence: CC BY 4.0"></a>
</p>

<p align="center">
  <a href="https://taleemsquare.github.io/k12-learning-tools/"><strong>Live demo</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#packages">Packages</a> ·
  <a href="#widgets">Widgets</a> ·
  <a href="docs/mcp.md">MCP server</a> ·
  <a href="docs/methodology.md">Methodology</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

Built and maintained by [TaleemSquare](https://taleemsquare.com/?utm_source=github&utm_medium=referral&utm_campaign=opensource_education&utm_content=readme_intro),
an online math and English tutoring school. Everything here is free to use in classrooms, homeschools, school
websites and your own products.

- **73 math topics**, from counting to derivatives, each with three levels, worked solutions and answer checking.
- **31 calculators** (fractions, percentages, ratios, equations, geometry, statistics, probability, units, trigonometry) that explain every step.
- **Printable worksheets** as HTML or PDF, with answer keys and worked solutions. Every sheet has an ID that prints it again.
- **12 original reading passages** with comprehension questions, plus phonics, grammar, vocabulary and spelling in American or British English.
- **Skills checks** with adaptive difficulty and published scoring rules, and **parent reports** built on the device.
- **A curriculum map** of 82 topics with prerequisites, Common Core codes and grade equivalents for the US, England, Canada, Australia and the IB.
- **18 widgets** as standard Web Components for any website, with [React components](packages/react) for all of them.
- **An [MCP server](docs/mcp.md)** that lets Claude, Cursor, VS Code, ChatGPT and other AI assistants set practice, check answers and explain every step.
- **No tracking.** No package makes network requests, sets cookies or sends analytics.

## Who it is for

| You are                 | Start with                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A teacher or tutor      | The [live demo](https://taleemsquare.github.io/k12-learning-tools/): print worksheets, use the widgets in class    |
| A school or blog editor | The [widgets](#widgets): one script tag and one element                                                            |
| A homeschool family     | The study planner and skills check widgets                                                                         |
| A developer             | The [npm packages](#packages) and the [API docs](docs/api.md)                                                      |
| A React developer       | [`@taleemsquare/react`](packages/react): one typed component per widget                                            |
| Using an AI assistant   | The [MCP server](docs/mcp.md): `npx -y @taleemsquare/mcp-server`                                                   |
| A curriculum specialist | [`@taleemsquare/curriculum`](packages/curriculum) and its [JSON dataset](packages/curriculum/data/curriculum.json) |

## Quick start

### Add a widget to any web page

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@taleemsquare/widgets@0.2/dist/cdn/taleemsquare-widgets.js"></script>

<ts-fraction-calculator></ts-fraction-calculator>
<ts-math-practice topic="add-unlike-fractions" count="10"></ts-math-practice>
<ts-reading-quiz passage="how-bees-help-plants" variant="en-GB"></ts-reading-quiz>
```

Or use an iframe, for platforms that do not allow scripts:

```html
<iframe src="https://taleemsquare.github.io/k12-learning-tools/embed.html?w=ts-multiplication-table"
        title="Multiplication table" width="100%" height="640" loading="lazy" style="border:0"></iframe>
```

More options, theming and React usage: [docs/embedding.md](docs/embedding.md).

### Use the packages in code

```bash
npm install @taleemsquare/math-engine @taleemsquare/worksheet-generator
```

```ts
import { checkAnswer, generateQuestionSet, fractionCalculator } from "@taleemsquare/math-engine";
import { createWorksheet, renderWorksheetPdf } from "@taleemsquare/worksheet-generator";

const quiz = generateQuestionSet({ topics: ["add-unlike-fractions"], count: 10, seed: "class-5b" });
checkAnswer(quiz[0], "11/12"); // { correct: true, feedback: "Correct!" } when 11/12 is the answer

fractionCalculator("3/4", "+", "1/6").result; // "11/12", with steps in .steps

const sheet = createWorksheet({ topics: ["long-division"], count: 20, difficulty: "mixed" });
const pdf = await renderWorksheetPdf(sheet, { paper: "a4", includeSolutions: true });
```

### Use the tools in an AI assistant

Add the MCP server to Claude Desktop, Cursor, VS Code, Windsurf or any MCP client:

```json
{
  "mcpServers": {
    "taleemsquare": { "command": "npx", "args": ["-y", "@taleemsquare/mcp-server"] }
  }
}
```

Then ask: "Make 8 practice questions on adding fractions and check my answers." Setup for each client and the tool list:
[docs/mcp.md](docs/mcp.md).

### Use the widgets in React

```bash
npm install @taleemsquare/react react
```

```tsx
import { FractionCalculator, GradeCheck } from "@taleemsquare/react";

<FractionCalculator accent="#2563eb" />;
<GradeCheck grade={5} subject="math" tutoringHelp={false} />;
```

## Packages

| Package                                                             | What it does                                                                                                               |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [`@taleemsquare/math-engine`](packages/math-engine)                 | Exact fractions, 31 step-by-step calculators and a deterministic question generator with answer checking. No dependencies. |
| [`@taleemsquare/worksheet-generator`](packages/worksheet-generator) | Worksheets as self-contained HTML or PDF, with answer keys and worked solutions, US Letter or A4.                          |
| [`@taleemsquare/english-tools`](packages/english-tools)             | Original passages with comprehension questions, phonics, vocabulary, grammar and spelling, US or UK spelling.              |
| [`@taleemsquare/assessment`](packages/assessment)                   | Adaptive skills checks with transparent scoring, and balanced parent decision tools.                                       |
| [`@taleemsquare/curriculum`](packages/curriculum)                   | Topic map with prerequisites, grade equivalence and a homeschool plan generator (CSV and calendar export).                 |
| [`@taleemsquare/report-generator`](packages/report-generator)       | Parent-friendly reports as HTML or PDF, built on the device.                                                               |
| [`@taleemsquare/widgets`](packages/widgets)                         | All 18 widgets as Web Components, plus a self-contained CDN bundle.                                                        |
| [`@taleemsquare/react`](packages/react)                             | Typed React components for all 18 widgets. Safe for server rendering; React 18 or later.                                     |
| [`@taleemsquare/mcp-server`](packages/mcp-server)                   | Model Context Protocol server: practice, answer checking, step-by-step solutions, worksheets and grade checks for AI assistants. |

## Widgets

| Element                        | What it is                                                               |
| ------------------------------ | ------------------------------------------------------------------------ |
| `<ts-fraction-calculator>`     | Add, subtract, multiply, divide and simplify fractions with steps        |
| `<ts-percentage-calculator>`   | Percent of a number, what percent, percent change                        |
| `<ts-multiplication-table>`    | Accessible times-table grid                                              |
| `<ts-multiplication-practice>` | Times-tables practice with strategy hints; progress stays in the browser |
| `<ts-math-practice>`           | Practice any topic (`topic="..."`) or a whole grade (`grade="5"`)        |
| `<ts-algebra-practice>`        | Equations, inequalities, expanding and factoring                         |
| `<ts-daily-challenge>`         | One question a day for a grade                                           |
| `<ts-reading-quiz>`            | Passage with comprehension questions                                     |
| `<ts-grammar-quiz>`            | Grammar, punctuation and parts of speech                                 |
| `<ts-vocabulary-practice>`     | Synonyms and antonyms                                                    |
| `<ts-english-practice>`        | Phonics, spelling, grammar or vocabulary (`activity="..."`)              |
| `<ts-worksheet-generator>`     | Print worksheets or download PDFs                                        |
| `<ts-readiness-checker>`       | Short skills check with a parent report                                  |
| `<ts-grade-check>`             | 10-question grade-level check (`grade`, `subject`, `country`) with a parent report |
| `<ts-study-planner>`           | Week-by-week learning plan with CSV and calendar export                  |
| `<ts-match-game>`              | Match fractions, times-table facts, synonyms or opposites                |
| `<ts-support-checker>`         | "Does my child need extra support?" with balanced, free-first guidance   |
| `<ts-tutoring-cost>`           | Cost and budget calculator using your own quoted prices                  |

Every widget accepts `accent="#2563eb"`, `theme="dark"` and `attribution="off"`. The optional attribution is a small,
`nofollow` brand link and can be turned off.

### Optional next steps and tutoring help (off by default)

Results from the checks (`<ts-readiness-checker>`, `<ts-grade-check>`, `<ts-support-checker>`) and the parent reports
include a "Next steps for parents" section: what the gaps mean and free practice links. If you add
`tutoring-help="on"` (widgets) or `tutoringHelp: { enabled: true }` (packages), the result also shows one clearly
labelled, `nofollow` link: "Book a free 45-minute assessment with a TaleemSquare teacher". It is **off unless you turn it on**,
it never carries anything about the child, and it only links to pages listed in
[`VERIFIED_PATHS`](packages/assessment/src/next-steps.ts). See [docs/embedding.md](docs/embedding.md#tutoring-help-optional).

## How accuracy is tested

- Every generator produces **1,200 questions per topic** (400 seeds × 3 levels) on every test run, and each answer must pass the answer checker.
- Arithmetic answers are **worked again by a separate expression parser**; division with remainders, expansions, factoring and equation solutions are checked by substitution.
- Fractions use **exact rational arithmetic**; nothing is rounded until it is displayed.
- **PDFs are rendered for every topic and level** and parsed back, and every character is checked to fit the PDF fonts.
- Content that needs a teacher's judgement (passages, word lists, curriculum placements) goes through a [teacher review](docs/teacher-review.md) issue before release.

Details: [docs/accuracy-testing.md](docs/accuracy-testing.md). Found a wrong answer? [Report it](https://github.com/taleemsquare/k12-learning-tools/issues/new?template=content-error.yml) and we will fix it.

## Privacy and child safety

- No network requests, cookies, fingerprinting or analytics in any package or widget.
- No names, emails or other personal data are asked for. Reports say "Your child" unless you choose a label.
- Only `<ts-multiplication-practice>` stores anything: practice counts in the browser's `localStorage`, with a button to clear them.
- The optional attribution link carries only campaign tags (`utm_source=widget`), never data about the user.
- The optional tutoring link is off by default, is labelled as coming from TaleemSquare, and carries only campaign tags.

See [docs/privacy.md](docs/privacy.md). These tools have not had a legal review for COPPA, GDPR-K or similar laws; if you
deploy them for children, check your own obligations.

## Limitations

- Skills checks are **practice checks**, not standardised or clinically validated tests, and they do **not** diagnose dyslexia, dyscalculia or any other learning difference.
- Grade placements for England, Canada, Australia and the IB are **age-equivalent estimates**, not quotations of those curricula. See [docs/curriculum-sources.md](docs/curriculum-sources.md).
- Reading passages are original; their grade bands are a guide, not a measured readability level.
- Questions are text-based; there are no generated diagrams yet.

## Development

```bash
pnpm install
pnpm test          # 244 tests
pnpm typecheck
pnpm lint
pnpm build
pnpm dev           # demo site at http://localhost:5173
```

Requirements: Node.js 20.19 or later, pnpm 10.

## Contributing

Bug reports, new topics, translations and teacher reviews are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](SECURITY.md).

## Licence

- Code: [MIT](LICENSE).
- Reading passages, word lists, questions written as data and the curriculum dataset: [CC BY 4.0](LICENSE-CONTENT). Please credit "TaleemSquare".
- The demo site's layout kit is the MIT-licensed [tasteskill](https://github.com/Leonxlnx/taste-skill) kit; fonts are Reddit Sans and JetBrains Mono (SIL Open Font Licence).

## About TaleemSquare

TaleemSquare teaches K-12 math and English online, one to one. We publish these tools as open source so that any
teacher, school or family can use them for free. If you are looking for free practice, see our
[free math worksheets](https://taleemsquare.com/math-worksheets?utm_source=github&utm_medium=referral&utm_campaign=opensource_education&utm_content=readme_about)
and [free math skill checks](https://taleemsquare.com/math-skill-checks?utm_source=github&utm_medium=referral&utm_campaign=opensource_education&utm_content=readme_about).
