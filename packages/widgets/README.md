# @taleemsquare/widgets

18 embeddable, accessible learning widgets as standard Web Components: calculators, times tables, math and English
practice, reading quizzes, a worksheet generator, a skills check, a study planner, a matching game and parent tools.
No tracking, no network requests, works offline.

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@taleemsquare/widgets@0.2/dist/cdn/taleemsquare-widgets.js"></script>
<ts-math-practice topic="add-unlike-fractions" count="10"></ts-math-practice>
```

Or with a bundler:

```bash
npm install @taleemsquare/widgets
```

```ts
import "@taleemsquare/widgets"; // registers every element
```

Every widget takes `accent`, `theme="dark"` and `attribution="off"`. The optional attribution is a small
`nofollow` brand link. Full attribute list, theming, events, React and iframe use:
[docs/embedding.md](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/embedding.md).

`<ts-readiness-checker>`, `<ts-grade-check>` and `<ts-support-checker>` accept `tutoring-help="on"` (default off) to show a
labelled "Book a free 45-minute assessment with a TaleemSquare teacher" link under the results; see
[docs/embedding.md](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/embedding.md#tutoring-help-optional).

Live playground: https://taleemsquare.github.io/k12-learning-tools/

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
