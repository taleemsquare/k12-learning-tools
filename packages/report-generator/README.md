# @taleemsquare/report-generator

Parent-friendly learning reports from [`@taleemsquare/assessment`](../assessment) results, as self-contained HTML or
as PDF. Built on the device; nothing is uploaded or stored, and no name is needed.

```bash
npm install @taleemsquare/report-generator
```

```ts
import { renderReportHtml, renderReportPdf } from "@taleemsquare/report-generator";

const html = renderReportHtml(result, {
  learnerLabel: "Your child", // default; avoid full names
  resources: [{ title: "Free fraction worksheets", url: "https://example.org/fractions" }], // https only
});
const pdf = await renderReportPdf(result, { paper: "a4" });
```

Add `parentNextSteps: true` (or `{ tutoringHelp: { enabled: true, utmSource: "my_site" } }`) for an optional, labelled
"Next steps for parents" section: what the gaps mean, free practice links and, only if you enable it, one link to book a
free 45-minute assessment with a TaleemSquare teacher. The tutoring link is off by default and never carries anything about the child.

All text is escaped; non-https links are dropped. The report always includes the scoring rules and the
"practice check, not a diagnosis" note.

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
