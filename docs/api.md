# API overview

Every package is ESM, ships TypeScript declarations and works in Node.js 20.19+ and modern browsers.
Each package README has examples; this page lists the main exports.

## @taleemsquare/math-engine

| Export                                                                                                                                               | Purpose                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `generateQuestion(topicId, { seed, difficulty })`                                                                                                    | One question (`prompt`, `answer`, `kind`, `solution` steps, optional `choices`, `hint`) |
| `generateQuestionSet({ topics, count, seed, difficulty })`                                                                                           | A set without repeated prompts; `difficulty: "mixed"` ramps easy to hard                |
| `questionFromId(id)`                                                                                                                                 | Recreates a question from its `topic:difficulty:seed` ID                                |
| `checkAnswer(question, input)`                                                                                                                       | `{ correct, almost?, feedback }`; never throws                                          |
| `TOPICS`, `getTopic`, `topicsForGrade(grade)`                                                                                                        | The 73 topics with grade bands and strands                                              |
| `fractionCalculator`, `simplifyFraction`, `mixedToImproper`, `improperToMixed`, `fractionToDecimal`, `decimalToFraction`                             | Fraction calculators with steps                                                         |
| `percentOf`, `whatPercent`, `percentChange`, `simplifyRatio`, `solveProportion`, `unitRate`, `ratioToFraction`                                       | Percent and ratio                                                                       |
| `solveLinear`, `solveSystem`, `lineThroughPoints`, `solveQuadratic`                                                                                  | Algebra                                                                                 |
| `area`, `perimeter`, `volume`, `pythagorean`, `describeData`, `standardDeviation`                                                                    | Geometry and statistics                                                                 |
| `convertUnits`, `celsiusToFahrenheit`, `fahrenheitToCelsius`, `simpleProbability`, `combinations`, `permutations`, `trigValue`, `solveRightTriangle` | Units, probability, trigonometry                                                        |
| `rational` (namespace), `rat`, `parseRational`, `formatFraction`, `formatMixed`, `formatDecimal`                                                     | Exact rational numbers                                                                  |
| `createRandom(seed)`, `seedFromString(text)`                                                                                                         | Deterministic random numbers                                                            |
| `compileExpression`, `expressionsEqual`, `evaluateArithmetic`                                                                                        | Safe expression evaluation (no `eval`)                                                  |

Every calculator returns `{ result, value, steps }` and throws `CalculatorInputError` with a readable message on bad input.

## @taleemsquare/worksheet-generator

`createWorksheet(options)`, `renderWorksheetHtml(ws, options)`, `renderWorksheetPdf(ws, options)` (also at `/pdf`),
`parseWorksheetId`, `worksheetFromId`, `toWinAnsi`.

## @taleemsquare/english-tools

`PASSAGES`, `getPassage`, `passagesForGrade`, `passageQuestions(passage, variant)`, `passageText`, `ENGLISH_ACTIVITIES`,
`generateEnglishQuestion`, `generateEnglishSet`, `localizeSpelling(text, "en-GB" | "en-US")`, and the word lists.

## @taleemsquare/assessment

`gradeDiagnostic(subject, grade, length)`, `gradeCheck(subject, grade)` (10 questions), `algebraReadiness()`, `readingSkillsCheck(grade)`, `customBlueprint(...)`,
`AssessmentSession` (`current`, `answer`, `skip`, `result`, `toJSON`, `fromJSON`), `SCORING`, `DISCLAIMER`,
`supportChecker`, `SUPPORT_QUESTIONS`, `tutoringCost`, `tutoringBudget`, `SUPPORT_FORMATS`, `PARENT_CHECKLIST`.

Next steps for parents (also at `@taleemsquare/assessment/next-steps`): `buildNextSteps(result, { tutoringHelp, maxPractice })`
returns `{ heading, meaning, practice, tutoringLink }`. `tutoringLink` is `null` unless `tutoringHelp.enabled === true`.
Helpers: `tutoringLinkFor`, `leadUrl(path, tags)` (throws for an unverified path), `tutoringPath(concern, grade, country)`,
`bookingPath(subject)`, `isVerifiedPath`, `VERIFIED_PATHS`.

## @taleemsquare/curriculum

`TOPIC_MAP`, `getCurriculumTopic`, `placeTopic(id, system)`, `topicsForGradeLevel(system, code, subject)`,
`orderTopics`, `prerequisiteChain`, `nextTopics`, `SYSTEMS`, `convertGrade`, `gradeForUsGrade`, `UAE`, `SOURCES`,
`createLearningPlan`, `planToCsv`, `planToIcs`, `DATASET_VERSION`. Plain JSON: `@taleemsquare/curriculum/curriculum.json`.

## @taleemsquare/report-generator

`buildReport(result, options)`, `renderReportHtml(result, options)`, `renderReportPdf(result, options)` (also at `/pdf`).
Options include `parentNextSteps: true | { tutoringHelp: { enabled, utmSource, ... } }` to add the optional
"Next steps for parents" section; `buildReport` returns it as `parentNextSteps` (or `null`).

## @taleemsquare/widgets

Importing the package registers all elements (`defineAll`). Classes are exported for subclassing; `WIDGETS` lists tags,
names and descriptions. See [embedding.md](embedding.md).

## @taleemsquare/react

One component per widget: `FractionCalculator`, `PercentageCalculator`, `MultiplicationTable`, `MultiplicationPractice`, `MathPractice`,
`AlgebraPractice`, `DailyChallenge`, `ReadingQuiz`, `GrammarQuiz`, `VocabularyPractice`, `EnglishPractice`, `WorksheetGenerator`,
`ReadinessChecker`, `GradeCheck`, `StudyPlanner`, `MatchGame`, `SupportChecker`, `TutoringCost`. All forward a `ref`, accept
`accent`, `theme`, `attribution`, `className`, `style` and `children`, and are safe for server rendering. Quizzes and checks take
`onComplete(event)`; the checks also take `tutoringHelp` (default off). `COMPONENTS` maps each tag to its component and
`registerWidgets()` loads and registers the elements in the browser. Props and events: [packages/react](../packages/react/README.md).

## @taleemsquare/mcp-server

`createServer(options)` returns an MCP `McpServer` with the ten tools registered; `startStdio(options)` and `startHttp(options)` start
the two transports. Options: `outputDir` (where `make_worksheet` may save files) and `tutoringHelp: false` (leave out
`tutoring_help`). `TOOL_NAMES`, `CALCULATOR_NAMES`, `buildTutoringHelp` and `VERSION` are also exported. Tools, inputs and privacy:
[mcp.md](mcp.md).
