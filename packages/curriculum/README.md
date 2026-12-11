# @taleemsquare/curriculum

An open K-12 Math and English topic map: prerequisites, Common Core domain codes, grade equivalence between the US,
England, Canada, Australia and the IB, links to official sources, and a learning-plan generator with CSV and calendar
export.

```bash
npm install @taleemsquare/curriculum
```

```ts
import {
  convertGrade,
  createLearningPlan,
  placeTopic,
  planToCsv,
  prerequisiteChain,
} from "@taleemsquare/curriculum";

convertGrade("us", "G3", "england")?.label; // "Year 4" (same typical age)
placeTopic("add-unlike-fractions", "australia"); // { from: "Year 5", to: "Year 6", strand: "Number", method: "age-equivalent-estimate" }
prerequisiteChain("quadratic-equations"); // ["factor-quadratics", "expand-binomials", ...]

const plan = createLearningPlan({
  system: "england",
  grade: "Y5",
  subjects: ["math", "english"],
  weeks: 12,
  daysPerWeek: 4,
  minutesPerSession: 30,
  startDate: "2027-01-04",
});
planToCsv(plan); // spreadsheet
```

The full dataset as JSON: `@taleemsquare/curriculum/curriculum.json` (also in `data/curriculum.json`).

## Status of the data

This is an **original mapping** (CC BY 4.0), not an official curriculum document. US placements are typical;
other systems' placements are **age-equivalent estimates** and are marked as such. Official documents are linked,
not copied. Sources and method: [docs/curriculum-sources.md](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/curriculum-sources.md).

The plan generator is a starting point, not an accredited homeschool programme.

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
