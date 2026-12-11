# @taleemsquare/worksheet-generator

Printable K-12 math worksheets with answer keys and worked solutions, as self-contained HTML or as PDF.
Every worksheet has an ID that recreates it exactly.

```bash
npm install @taleemsquare/worksheet-generator
```

```ts
import {
  createWorksheet,
  renderWorksheetHtml,
  renderWorksheetPdf,
  worksheetFromId,
} from "@taleemsquare/worksheet-generator";
import { writeFile } from "node:fs/promises";

const ws = createWorksheet({
  topics: ["long-division", "factors-multiples"],
  count: 20,
  difficulty: "mixed",
  seed: "class-5b",
});
ws.id; // "long-division.factors-multiples_x20_..." – print the same sheet again with worksheetFromId(ws.id)

await writeFile("sheet.html", renderWorksheetHtml(ws, { paper: "a4", includeSolutions: true }));
await writeFile(
  "sheet.pdf",
  await renderWorksheetPdf(ws, { paper: "letter", footerText: "Room 7" }),
);
```

Options: `paper` (`letter` or `a4`), `columns` (1 or 2), `showNameLine`, `includeAnswerKey` (default true),
`includeSolutions`, `footerText`, `footerUrl` (https only), `lang`.

The HTML is one file with no scripts or external requests and a `noindex` tag. The PDF uses the standard PDF fonts;
maths symbols outside their character set are written out (π → pi, √ → sqrt). In the browser, import
`@taleemsquare/worksheet-generator/pdf` lazily so the PDF library only loads when it is needed.

Topics: see [`@taleemsquare/math-engine`](../math-engine/README.md#topics).

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
