# MCP server

[`@taleemsquare/mcp-server`](../packages/mcp-server) is a [Model Context Protocol](https://modelcontextprotocol.io) server. It lets an AI
assistant (Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, ChatGPT developer mode and others) use the K-12 tools in this
repository: practice questions, answer checking, step-by-step solutions, worksheets, reading passages, grade checks and a
curriculum lookup.

```bash
npx -y @taleemsquare/mcp-server
```

Install snippets for each client are in the [package README](../packages/mcp-server/README.md#install).

## Why use it

The assistant does not have to do the arithmetic or invent the questions. Every question, answer and worked solution comes
from the same tested code as the rest of this repository, so the assistant can set practice, mark it and explain it without
getting a fraction sum wrong.

## Tools

All ten tools are read-only (`readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`, `idempotentHint: true`).
The one exception is described under [Saving worksheets](#saving-worksheets).

| Tool                 | Inputs                                                                                                  | Returns                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `list_topics`        | `subject?` (`math`, `english`, `all`), `grade?` (0 to 12), `strand?`                                    | Topic IDs, titles, grade bands, strands; reading passages                                 |
| `curriculum_lookup`  | `country` (`US`, `UK`, `CA`, `AU`, `AE`), `grade?`, `system?` (for `AE`), `subject?`, `topicId?`        | The grade, equivalent grades in other systems and the usual topics; or one topic's place, prerequisites and next topics |
| `generate_practice`  | `topic`, `level?` (`easy`, `medium`, `hard`, `mixed`), `count?` (1 to 20), `seed?`, `variant?`, `includeAnswers?` | Questions with IDs; answers only if asked for                                |
| `check_answer`       | `questionId`, `answer`, `variant?`                                                                      | `correct`, feedback, the correct answer and the worked solution                           |
| `solve_step_by_step` | `calculator` (one of 31), `inputs`                                                                      | The result and every step                                                                 |
| `make_worksheet`     | `topics`, `count?` (1 to 60), `level?`, `seed?`, `title?`, `paper?`, `includeAnswerKey?`, `includeSolutions?`, `save?` | A summary and a self-contained HTML page                                  |
| `reading_passage`    | `passageId?` or `grade?`, `index?`, `variant?`, `includeQuestions?`, `includeAnswers?`                  | Passage text and comprehension questions; with no input, the list of passages             |
| `grade_check`        | `subject`, `grade` (0 to 12), `seed?`                                                                   | Ten questions (with a passage for English up to Grade 8) and the seed                     |
| `score_grade_check`  | `subject`, `grade`, `seed`, `answers` (up to 10, empty string skips)                                    | Score, strengths, skills to practise, next steps and which topic IDs to practise          |
| `tutoring_help`      | `subject?`, `grade?`, `country?`, `concern?`                                                            | Facts about TaleemSquare's tutoring and verified links                                    |

### Calculators

`solve_step_by_step` takes the name of a `@taleemsquare/math-engine` function and its inputs as an object. The tool description lists
the inputs of each one, so the assistant knows what to send:

`fractionCalculator`, `simplifyFraction`, `mixedToImproper`, `improperToMixed`, `fractionToDecimal`, `decimalToFraction`,
`percentOf`, `whatPercent`, `percentChange`, `simplifyRatio`, `solveProportion`, `unitRate`, `ratioToFraction`, `solveLinear`,
`solveSystem`, `lineThroughPoints`, `solveQuadratic`, `area`, `perimeter`, `volume`, `pythagorean`, `describeData`,
`standardDeviation`, `convertUnits`, `celsiusToFahrenheit`, `fahrenheitToCelsius`, `simpleProbability`, `combinations`,
`permutations`, `trigValue`, `solveRightTriangle`.

```json
{ "calculator": "fractionCalculator", "inputs": { "a": "3/4", "op": "+", "b": "1/6" } }
```

Bad input returns a tool error that names the expected inputs, so the assistant can correct itself.

### Question IDs

Questions have stable IDs: `topic:level:seed` (for example `add-unlike-fractions:2:123456`) or `passage:<passage-id>:<number>`. The
same ID always rebuilds the same question, which is why `check_answer` needs no stored state. Pass the same `variant`
(`en-US` or `en-GB`) to `check_answer` that you used to make an English question.

### Grade checks

`grade_check` returns the 10 questions of a fixed (not adaptive) check. The assistant asks them in order and sends the answers to
`score_grade_check` together with the `seed` that `grade_check` returned. The server rebuilds the same check from the seed and
scores it, so nothing about the child is stored anywhere. Scoring follows the published rules in
[`@taleemsquare/assessment`](../packages/assessment). It is a practice check, not a standardised test or a diagnosis.

### Saving worksheets

By default `make_worksheet` only returns HTML and writes nothing. If the person running the server sets an output folder
(`--output-dir /path` or the `TALEEMSQUARE_MCP_OUTPUT_DIR` environment variable), `save: "html"`, `"pdf"` or `"both"` also writes
`worksheet-<id>.html` and `.pdf` into that folder. The assistant cannot choose a path, so it cannot write anywhere else. When a
folder is set, the tool reports `readOnlyHint: false`, because it can then create a file.

## Tutoring help

Only `tutoring_help` returns links to TaleemSquare. Its description says so plainly: it is information from TaleemSquare, the
company that maintains this server and runs an online tutoring school, and it should be called only when the user asks about
tutoring or extra help. No other tool returns any link. The tool returns the verified facts below and links built with
`leadUrl` from [`@taleemsquare/assessment`](../packages/assessment), which only accepts pages in `VERIFIED_PATHS`:

- Live one-to-one online classes with a real teacher (not AI), 45 minutes, on Google Meet or Zoom.
- Math and English for K-12, following US, UK, Canada and Australia curricula.
- A female supervisor joins every class, every class is recorded and parents can join any class.
- The same teacher every class, and families can switch teacher at no extra cost.
- The first step is a free 45-minute one-to-one assessment, booked without payment or card details.
- Monthly plans with no contract. Prices are on the pricing page and are not repeated by the server.

Links look like `https://taleemsquare.com/free-math-assessment?utm_source=mcp_server&utm_medium=referral&utm_campaign=opensource_education&utm_content=tutoring_help_booking`.
They carry campaign tags only, never anything about a child. To leave the tool out completely, start the server with
`--no-tutoring-help`.

## Streamable HTTP

```bash
npx -y @taleemsquare/mcp-server --http --port 3333
```

The endpoint is `http://127.0.0.1:3333/mcp`. It is stateless: every request is handled by a fresh server, and only `POST` is
accepted. By default it listens on this computer only and rejects requests whose `Host` or `Origin` is not `localhost`,
`127.0.0.1` or `[::1]`, which blocks DNS rebinding from web pages.

The server has **no authentication**. If you bind it to another address with `--host` (for a remote-only client such as ChatGPT
developer mode), put HTTPS and your own authentication in front of it. The host and origin checks are switched off for
non-local addresses.

## Privacy

- No network requests, cookies, analytics or accounts. The tests block network access, so they would fail if a tool tried to use it.
- Nothing is kept between calls. Grade checks are scored from the seed and the answers in the request.
- The server does not log tool inputs.
- Files are written only when the person running the server chose a folder.

## Listing the server

The package carries `"mcpName": "io.github.taleemsquare/k12-learning-tools"` and a
[`server.json`](../packages/mcp-server/server.json) for the [official MCP Registry](https://registry.modelcontextprotocol.io). The release
workflow publishes the npm package and then the registry entry using GitHub OIDC.
