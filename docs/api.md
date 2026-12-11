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

`gradeDiagnostic(subject, grade, length)`, `algebraReadiness()`, `readingSkillsCheck(grade)`, `customBlueprint(...)`,
`AssessmentSession` (`current`, `answer`, `skip`, `result`, `toJSON`, `fromJSON`), `SCORING`, `DISCLAIMER`,
`supportChecker`, `SUPPORT_QUESTIONS`, `tutoringCost`, `tutoringBudget`, `SUPPORT_FORMATS`, `PARENT_CHECKLIST`.

## @taleemsquare/curriculum

`TOPIC_MAP`, `getCurriculumTopic`, `placeTopic(id, system)`, `topicsForGradeLevel(system, code, subject)`,
`orderTopics`, `prerequisiteChain`, `nextTopics`, `SYSTEMS`, `convertGrade`, `gradeForUsGrade`, `UAE`, `SOURCES`,
`createLearningPlan`, `planToCsv`, `planToIcs`, `DATASET_VERSION`. Plain JSON: `@taleemsquare/curriculum/curriculum.json`.

## @taleemsquare/report-generator

`buildReport(result, options)`, `renderReportHtml(result, options)`, `renderReportPdf(result, options)` (also at `/pdf`).

## @taleemsquare/widgets

Importing the package registers all elements (`defineAll`). Classes are exported for subclassing; `WIDGETS` lists tags,
names and descriptions. See [embedding.md](embedding.md).
