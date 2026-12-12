# @taleemsquare/react

Typed React components for the 18 learning widgets in [`@taleemsquare/widgets`](../widgets): calculators, times tables,
math and English practice, reading quizzes, a worksheet generator, grade checks, a study planner and parent tools.
Safe for server rendering. Needs React 18 or later (the tests run on React 19). No tracking, no network requests.

```bash
npm install @taleemsquare/react react
```

```tsx
import { FractionCalculator, GradeCheck, MathPractice } from "@taleemsquare/react";

export function Page() {
  return (
    <>
      <FractionCalculator accent="#2563eb" />
      <MathPractice topic="add-unlike-fractions" count={10} onComplete={(e) => console.log(e.detail)} />
      <GradeCheck grade={5} subject="math" tutoringHelp={false} />
    </>
  );
}
```

## How it works

Each component renders one custom element (for example `<ts-fraction-calculator>`). The elements are loaded and
registered in the browser only, after the first render, so server rendering never touches browser-only code and there is
no hydration mismatch. The `"use client"` directive is included, so the components work in the Next.js App Router.

- **Ref:** every component forwards its `ref` to the element (an `HTMLElement`).
- **Fallback:** children show until the widget loads, and when scripts are off.
- **Updates:** change a prop and the widget updates. For props the element only reads when it is created (such as `a`
  on `FractionCalculator`), the element is created again.
- **Styling:** `className` and `style` are passed on, and the widgets accept the `--ts-*` CSS variables described in the
  [embedding guide](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/embedding.md#styling).

## Props

Every component accepts `accent` (hex colour), `theme` (`"light"` or `"dark"`), `attribution` (set to `false` to remove the
small footer link), `className`, `style`, `id` and `children`.

| Component                | Element                      | Own props                                                                      |
| ------------------------ | ---------------------------- | ------------------------------------------------------------------------------ |
| `FractionCalculator`     | `<ts-fraction-calculator>`   | `a`, `op`, `b`                                                                 |
| `PercentageCalculator`   | `<ts-percentage-calculator>` | `mode`                                                                         |
| `MultiplicationTable`    | `<ts-multiplication-table>`  | `size`                                                                         |
| `MultiplicationPractice` | `<ts-multiplication-practice>` | `tables`, `count`                                                            |
| `MathPractice`           | `<ts-math-practice>`         | `topic`, `topics`, `grade`, quiz props                                         |
| `AlgebraPractice`        | `<ts-algebra-practice>`      | the same as `MathPractice`                                                     |
| `DailyChallenge`         | `<ts-daily-challenge>`       | `grade`, quiz props                                                            |
| `ReadingQuiz`            | `<ts-reading-quiz>`          | `passage`, `grade`, `variant`, quiz props                                      |
| `GrammarQuiz`            | `<ts-grammar-quiz>`          | `activity`, `variant`, quiz props                                              |
| `VocabularyPractice`     | `<ts-vocabulary-practice>`   | `activity`, `variant`, quiz props                                              |
| `EnglishPractice`        | `<ts-english-practice>`      | `activity`, `variant`, quiz props                                              |
| `WorksheetGenerator`     | `<ts-worksheet-generator>`   | `topic`                                                                        |
| `ReadinessChecker`       | `<ts-readiness-checker>`     | `grade`, `subject`, tutoring props, `onComplete`                               |
| `GradeCheck`             | `<ts-grade-check>`           | `grade`, `subject`, tutoring props, `onComplete`                               |
| `StudyPlanner`           | `<ts-study-planner>`         | `system`, `grade`                                                              |
| `MatchGame`              | `<ts-match-game>`            | `set`, `pairs`                                                                 |
| `SupportChecker`         | `<ts-support-checker>`       | `subject`, `grade`, tutoring props                                             |
| `TutoringCost`           | `<ts-tutoring-cost>`         | `currency`                                                                     |

Quiz props: `count`, `difficulty` (1 to 3), `seed`, `mode` (`"practice"` or `"game"`), `heading`, `onComplete`.

## Events

Quizzes and checks fire `onComplete` when the person finishes. It receives the `ts-complete` event:

- quizzes: `event.detail` is `{ correct, total }` (type `QuizResult`);
- `GradeCheck` and `ReadinessChecker`: `event.detail` is `{ result }` with the assessment result (type `CheckResult`).

Nothing is sent anywhere by the widget. What you do with the result is up to you.

## Optional tutoring help (off by default)

`GradeCheck`, `ReadinessChecker` and `SupportChecker` can show one labelled, `nofollow` link under the results: "Book a
free 45-minute assessment with a TaleemSquare teacher". It is off unless you pass `tutoringHelp`, and it never carries
anything about the child.

```tsx
<GradeCheck grade={5} subject="math" country="US" tutoringHelp utmSource="my_school_site" />
```

`utmSource`, `utmCampaign`, `utmContent` and `country` only change the campaign tags and the page chosen. See the
[embedding guide](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/embedding.md#tutoring-help-optional).

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
