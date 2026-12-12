# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the packages use [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-12

### Added

- `@taleemsquare/assessment`: `buildNextSteps()` and the `@taleemsquare/assessment/next-steps` entry point: what the gaps mean, free practice links, and an optional, labelled link to book a free 45-minute assessment with a TaleemSquare teacher. The link is off by default (`tutoringHelp: { enabled: true }`), only points to verified pages, and never carries anything about the child. Also `gradeCheck(subject, grade)`, a 10-question grade-level check.
- `@taleemsquare/report-generator`: optional `parentNextSteps` report option (HTML and PDF).
- `@taleemsquare/widgets`: new `<ts-grade-check>` widget; `tutoring-help="on"` (default off), `utm-source`, `utm-campaign`, `utm-content` and `country` attributes on `<ts-readiness-checker>`, `<ts-support-checker>` and `<ts-grade-check>`; free practice links under check results.
- `@taleemsquare/mcp-server` (new): a Model Context Protocol server with ten read-only tools: `list_topics`, `curriculum_lookup`, `generate_practice`, `check_answer`, `solve_step_by_step` (all 31 calculators), `make_worksheet`, `reading_passage`, `grade_check`, `score_grade_check` and `tutoring_help`. Runs over stdio (`npx -y @taleemsquare/mcp-server`) or stateless Streamable HTTP (`--http --port`). Files are saved only when the person running the server sets `--output-dir`. Only `tutoring_help` returns TaleemSquare links (verified pages, `utm_source=mcp_server`); `--no-tutoring-help` removes it. Includes `mcpName` and a `server.json` for the official MCP Registry. See [docs/mcp.md](docs/mcp.md).
- `@taleemsquare/react` (new): typed React components for all 18 widgets, safe for server rendering (elements are registered in the browser only), with forwarded refs, an `onComplete` event prop and `react >=18` as a peer dependency.
- Release workflow: a new `mcp-registry` job lists the MCP server in the official registry after the npm publish.
- Demo site: the parent tools show the tutoring link (tagged `utm_source=github`); the copyable embed code does not include it.

### Changed

- All packages are version 0.2.0 (nine packages with the two new ones). Behaviour of existing APIs and of `attribution="off"` is unchanged.
- Parent reports downloaded from the checker widgets now include the "Next steps for parents" section (free practice links).

### Fixed

- `@taleemsquare/widgets`: the widget elements had methods and fields (`seed`, `grade`, `variant`, `tables`, `pairs`) with the same names as attributes. Frameworks that set properties on custom elements (React 19, Vue) therefore overwrote them, and `<ts-math-practice seed="4">` failed with "this.seed is not a function". They are renamed, and a test checks that no documented attribute is also a property.
- `@taleemsquare/math-engine`: in "how many real solutions" quadratic questions, the worked discriminant step now puts negative values in brackets, e.g. `(−5)² − 4 × 1 × (−15) = 85` instead of `−5² − 4 × 1 × −15 = 85`. Answers were already correct.
- `@taleemsquare/math-engine`: place-value questions now name the place ("the digit 9 in the tens place of 3,997") when the digit appears more than once in the number, so the question has only one right answer.
- `@taleemsquare/english-tools`: the correct choice in the 48 passage questions was B for 37 of them, which made guessing easy. Choices are now rotated (relative order kept) so correct answers are spread evenly over A to D.

## [0.1.0] - 2026-12-11

First public release.

### Added

- `@taleemsquare/math-engine`: exact rational arithmetic, 31 calculators with steps, 73 question generators (K to Grade 12) with three levels, worked solutions and an answer checker (numbers, fractions, expressions, inequalities, pairs, sets, times, choices).
- `@taleemsquare/worksheet-generator`: HTML and PDF worksheets with answer keys, worked solutions and reprintable worksheet IDs.
- `@taleemsquare/english-tools`: 12 original passages with 48 questions, phonics, vocabulary, grammar and spelling activities, American and British spelling.
- `@taleemsquare/assessment`: adaptive skills checks with published scoring, algebra readiness and reading checks, parent support checker, tutoring cost and budget calculators.
- `@taleemsquare/curriculum`: 82-topic map with prerequisites, Common Core domain codes, grade equivalence for the US, England, Canada, Australia and IB, learning plan generator with CSV and iCalendar export, JSON dataset.
- `@taleemsquare/report-generator`: parent reports as HTML and PDF.
- `@taleemsquare/widgets`: 17 Web Components and a CDN bundle.
- Demo site with a widget playground and iframe embed page.

[0.2.0]: https://github.com/taleemsquare/k12-learning-tools/releases/tag/v0.2.0
[0.1.0]: https://github.com/taleemsquare/k12-learning-tools/releases/tag/v0.1.0
