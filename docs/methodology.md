# Educational methodology

## Practice design

- **One skill at a time.** Each topic practises one skill, with three levels: easy (the core idea with friendly numbers), medium (the usual grade-level form) and hard (multi-step, larger or negative numbers, or mixed numbers).
- **Worked solutions, not just answers.** Every question carries the steps a teacher would write on the board, in plain words, with the working on its own line.
- **Accept every correct form.** The answer checker accepts equal values (3/4, 0.75, 6/8 where allowed), "x = 5" or "5", "4 > x" for "x < 4", 24-hour or 12-hour times, and choice letters. When the value is right but the form is not (an unsimplified fraction when simplest form is asked for), it says so instead of marking it wrong.
- **Deterministic.** The same topic, level and seed always gives the same questions, so worksheets can be printed again and classes can compare.
- **Prerequisites first.** The curriculum map records which skills a topic builds on; plans and recommendations follow that order.

## Skills checks

The assessment engine is a practice check, not a test. Its rules are published in code (`SCORING` in `@taleemsquare/assessment`):

- Each skill starts at medium difficulty. A correct answer moves the next question in that skill up one level; an incorrect answer moves it down one level.
- **Secure:** at least 80% correct on 3 or more questions, with at least one correct at medium or hard.
- **Developing:** at least 50% correct on 2 or more questions, but not yet secure.
- **Needs practice:** under 50% correct on 2 or more questions.
- **Not enough evidence:** fewer than 2 answered (skipped questions do not count).

These thresholds were chosen by the authors for practice purposes. They are not normed, standardised or clinically validated, and a check never diagnoses a learning difference.

## Reading

Passages are original, written for this project, and grouped into grade bands (K–1, 2–3, 4–5, 6–8) by length, vocabulary and sentence complexity. Each passage has four questions covering literal recall, inference, vocabulary in context, main idea, sequence or author's purpose, each with an explanation that points back to the text.

## Parent tools

The support checker gives balanced guidance. When answers suggest a child is on track, it suggests only free options. Paid options (small groups, tutoring) appear only at the higher levels, always after free options such as talking to the class teacher. No prices are built into the cost calculator; families enter what they have been quoted.

## Review

Generated maths is checked automatically (see [accuracy-testing.md](accuracy-testing.md)). Written content and curriculum placements are reviewed by teachers through the process in [teacher-review.md](teacher-review.md).
