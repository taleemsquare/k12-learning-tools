# Embedding the widgets

## Script tag (recommended)

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@taleemsquare/widgets@0.1/dist/cdn/taleemsquare-widgets.js"></script>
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

Topic IDs are listed in [`packages/math-engine`](../packages/math-engine/README.md#topics); passage IDs in [`packages/english-tools`](../packages/english-tools/README.md#passages).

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

Install `@taleemsquare/widgets` and import it once; then use the elements like any HTML element. React 19 passes attributes to custom elements directly.

```jsx
import "@taleemsquare/widgets";

export function Practice() {
  return <ts-math-practice topic="two-step-equations" count="8" />;
}
```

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
