# @taleemsquare/assessment

Transparent, local skills checks for K-12 Math and Reading/English, with adaptive difficulty and published scoring,
plus balanced parent decision tools. Nothing is sent anywhere.

```bash
npm install @taleemsquare/assessment
```

```ts
import { AssessmentSession, gradeDiagnostic, SCORING } from "@taleemsquare/assessment";

const session = new AssessmentSession(gradeDiagnostic("math", 4, "short"));
while (!session.isComplete) {
  const q = session.current(); // show q.prompt (and q.choices)
  session.answer(await ask(q)); // returns { correct, feedback }
}
const result = session.result(); // per-skill bands, strengths, next steps, disclaimer
localStorage.setItem("check", JSON.stringify(session.toJSON())); // optional: resume later with AssessmentSession.fromJSON
```

Blueprints: `gradeDiagnostic(subject, grade, "short" | "standard")`, `gradeCheck(subject, grade)` (exactly 10 questions), `algebraReadiness()`, `readingSkillsCheck(grade)`,
`customBlueprint({...})`.

## Scoring (published)

- Each skill starts at medium; a correct answer moves the next one up a level, a wrong one down.
- **Secure**: ≥ 80% on 3+ questions, at least one correct at medium or hard. **Developing**: ≥ 50% on 2+. **Needs practice**: < 50% on 2+. **Not enough evidence**: fewer than 2 answered.

These are practice thresholds, not normed or clinically validated cut-offs. A check is never a diagnosis.

## Parent tools

```ts
import {
  supportChecker,
  SUPPORT_QUESTIONS,
  tutoringCost,
  tutoringBudget,
} from "@taleemsquare/assessment";

supportChecker({ homework: 1, grades: 2, teacher: 3 }); // balanced guidance; free options first
tutoringCost({ pricePerSession: 20, sessionsPerWeek: 2, minutesPerSession: 45, weeksPerYear: 40 });
tutoringBudget({ monthlyBudget: 120, pricePerSession: 15 });
```

The support checker only mentions paid help at the higher levels and always after free options such as the class
teacher. No prices are built in.

## Next steps for parents (optional)

```ts
import { buildNextSteps } from "@taleemsquare/assessment"; // or "@taleemsquare/assessment/next-steps"

const section = buildNextSteps(result); // what the gaps mean + free practice links; tutoringLink is null
const withHelp = buildNextSteps(result, {
  tutoringHelp: { enabled: true, utmSource: "my_school_site", country: "US" },
});
withHelp.tutoringLink; // { label: "Book a free 45-minute assessment with a TaleemSquare teacher", url, rel: "nofollow noopener", ... }
```

The tutoring link is **off unless `enabled: true`**. It only points to verified taleemsquare.com pages, carries campaign tags
only, and never includes anything about the child.

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
