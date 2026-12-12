# Embedding the widgets

## Script tag (recommended)

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@taleemsquare/widgets@0.2/dist/cdn/taleemsquare-widgets.js"></script>
<ts-math-practice grade="5" count="10"></ts-math-practice>
```

The bundle registers every element. The PDF library (about 180 KB gzipped) loads only when someone downloads a PDF.

## Common attributes

| Attribute             | Widgets                                                         | Example                                                                  |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `accent`              | all                                                             | `accent="#e11d48"`                                                       |
| `theme`               | all                                                             | `theme="dark"`                                                           |
| `attribution`         | all                                                             | `attribution="off"`                                                      |
| `topic`, `topics`     | math practice                                                   | `topic="long-division"` or `topics="ratios,unit-rate"`                   |
| `grade`               | math practice, daily challenge, reading quiz, readiness checker | `grade="3"` (K = 0)                                                      |
| `count`, `difficulty` | quizzes                                                         | `count="15" difficulty="3"`                                              |
| `seed`                | quizzes                                                         | `seed="week-12"` gives everyone the same questions                       |
| `mode`                | quizzes                                                         | `mode="game"` shows a streak counter                                     |
| `activity`            | English practice                                                | `activity="spelling"`, `"synonyms"`, `"grammar-usage"`, `"short-vowels"` |
| `variant`             | English widgets                                                 | `variant="en-GB"` for British spelling                                   |
| `passage`             | reading quiz                                                    | `passage="the-bridge-team"`                                              |
| `set`, `pairs`        | match game                                                      | `set="multiplication" pairs="8"`                                         |
| `tables`, `count`     | times tables                                                    | `tables="6,7,8" count="30"`                                              |
| `currency`            | tutoring cost                                                   | `currency="£"`                                                           |
| `subject`, `grade`, `country` | grade check (also `subject` and `grade` on readiness and support checkers) | `grade="5" subject="math" country="US"`; `grade` is the US grade, UK Year = grade + 1 |
| `tutoring-help`       | readiness checker, support checker, grade check                 | `tutoring-help="on"` (default off)                                       |
| `utm-source`, `utm-campaign`, `utm-content` | the same three, only when `tutoring-help="on"` | `utm-source="my_school_site"`                                    |

Topic IDs are listed in [`packages/math-engine`](../packages/math-engine/README.md#topics); passage IDs in [`packages/english-tools`](../packages/english-tools/README.md#passages).

## Tutoring help (optional)

`<ts-readiness-checker>`, `<ts-grade-check>` and `<ts-support-checker>` can show one extra link under the results:
**"Book a free 45-minute assessment with a TaleemSquare teacher"**. It is **off by default**. Turn it on only if you are
happy to link to TaleemSquare, an online tutoring school (the company behind these tools):

```html
<ts-grade-check grade="5" subject="math" country="US" tutoring-help="on" utm-source="my_school_site"></ts-grade-check>
```

- The link is labelled, says who it goes to, and uses `rel="nofollow noopener"`.
- It goes to a page that exists on taleemsquare.com (the free math assessment page for math, the reading tutoring page for English).
- The URL carries campaign tags only: `utm_source` (your `utm-source`, default `widget`), `utm_medium=referral`, `utm_campaign` (default `opensource_widgets`) and `utm_content` (default `<widget>_results`). Tags are lowercased and limited to letters, digits and underscores.
- Nothing about the child (name, grade, answers, scores) is ever put in the URL. The page path is chosen from the subject only.
- `attribution="off"` still removes the small attribution footer; the two settings are independent.
- The downloaded parent report from the checkers includes the same "Next steps for parents" section.

The iframe host (`embed.html`) accepts the same attributes in the query string.

## Styling

Widgets use Shadow DOM, so your site's CSS does not break them. Set CSS custom properties on the element to match your site:

```css
ts-fraction-calculator {
  --ts-accent: #0f766e;
  --ts-font: "Inter", system-ui, sans-serif;
  --ts-radius: 6px;
}
```

Available: `--ts-accent`, `--ts-accent-ink`, `--ts-ink`, `--ts-muted`, `--ts-surface`, `--ts-soft`, `--ts-line`, `--ts-good`, `--ts-bad`, `--ts-radius`, `--ts-font`.

## Events

Quizzes and checks dispatch a `ts-complete` event (it bubbles out of the shadow root):

```js
document.addEventListener("ts-complete", (e) => console.log(e.detail)); // { correct, total } or { result }
```

## React, Vue and other frameworks

For React, use [`@taleemsquare/react`](../packages/react/README.md): typed components for all 18 widgets, safe for server rendering, with
a forwarded `ref` and an `onComplete` event prop.

```tsx
import { GradeCheck, MathPractice } from "@taleemsquare/react";

export function Practice() {
  return (
    <>
      <MathPractice topic="two-step-equations" count={8} onComplete={(e) => console.log(e.detail)} />
      <GradeCheck grade={5} subject="math" tutoringHelp={false} />
    </>
  );
}
```

For Vue and other frameworks, install `@taleemsquare/widgets`, import it once and use the elements like any HTML element. No
attribute name is also a property of an element, so frameworks that set properties on custom elements (React 19, Vue) pass the
values through as attributes.

To register only some widgets, import a sub-module: `@taleemsquare/widgets/calculators`, `/practice`, `/multiplication`, `/tools` or `/games`, and call its `define…` function.

## iframe

For platforms that block scripts (some LMSs and site builders):

```html
<iframe src="https://taleemsquare.github.io/k12-learning-tools/embed.html?w=ts-reading-quiz&passage=how-bees-help-plants"
        title="Reading quiz" width="100%" height="720" loading="lazy" style="border:0"></iframe>
```

Only known widget tags and a fixed list of attributes are read from the URL. The page posts `{ type: "ts-widget-height", height }` to the parent so you can resize the iframe.

## WordPress

Add a "Custom HTML" block with the script tag and the element. If your theme strips `<script>`, use the iframe instead.
