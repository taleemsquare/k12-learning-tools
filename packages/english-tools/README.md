# @taleemsquare/english-tools

Original K-12 reading passages with comprehension questions, plus phonics, vocabulary, grammar and spelling practice,
in American or British spelling. Practice only: nothing here screens for or diagnoses dyslexia or any other
learning difference.

```bash
npm install @taleemsquare/english-tools
```

```ts
import { checkAnswer } from "@taleemsquare/math-engine";
import {
  generateEnglishSet,
  getPassage,
  localizeSpelling,
  passageQuestions,
} from "@taleemsquare/english-tools";

const passage = getPassage("where-rain-comes-from");
const questions = passageQuestions(passage, "en-US"); // 4 multiple-choice questions with explanations
checkAnswer(questions[0], questions[0].answer); // { correct: true, ... }

const spelling = generateEnglishSet({
  activities: ["spelling"],
  count: 10,
  seed: "week-3",
  variant: "en-GB",
});
localizeSpelling("My favorite color is gray.", "en-GB"); // "My favourite colour is grey."
```

## Passages

<!-- PASSAGES:START -->
| ID | Title | Type | Grades | Words |
| --- | --- | --- | --- | --- |
| `pip-and-the-red-ball` | Pip and the Red Ball | fiction | K–1 | 50 |
| `seeds-need-help` | Seeds Need Help to Grow | nonfiction | K–1 | 52 |
| `the-lost-kite` | The Lost Kite | fiction | 2–3 | 143 |
| `how-bees-help-plants` | How Bees Help Plants | nonfiction | 2–3 | 127 |
| `market-day` | Market Day | fiction | 2–3 | 135 |
| `the-lighthouse-logbook` | The Lighthouse Logbook | fiction | 4–5 | 177 |
| `where-rain-comes-from` | Where Does Rain Come From? | nonfiction | 4–5 | 159 |
| `science-fair-surprise` | The Science Fair Surprise | fiction | 4–5 | 156 |
| `volcanoes-windows-into-earth` | Volcanoes: Windows into the Earth | nonfiction | 6–8 | 196 |
| `the-bridge-team` | The Bridge Team | fiction | 6–8 | 168 |
| `why-we-sleep` | Why We Sleep | nonfiction | 6–8 | 188 |
| `letters-across-the-ocean` | Letters Across the Ocean | fiction | 6–8 | 201 |
<!-- PASSAGES:END -->

Grade bands are a guide to typical difficulty, not a measured readability level.

## Activities

<!-- ACTIVITIES:START -->
| ID | Activity | Skill | Grades |
| --- | --- | --- | --- |
| `short-vowels` | Short vowel sounds | phonics | K–1 |
| `digraphs-and-blends` | Digraphs and blends | phonics | 1–2 |
| `magic-e` | Silent e (magic e) | phonics | 1–2 |
| `synonyms` | Synonyms | vocabulary | 1–10 |
| `antonyms` | Antonyms | vocabulary | K–10 |
| `parts-of-speech` | Parts of speech | grammar | 1–8 |
| `grammar-usage` | Grammar and punctuation | grammar | 1–10 |
| `spelling` | Spelling | spelling | 1–9 |
| `us-uk-spelling` | American and British spelling | spelling | 3–8 |
<!-- ACTIVITIES:END -->

## Content licence

Passages, questions and word lists are licensed CC BY 4.0. Credit: "TaleemSquare K-12 Learning Tools".

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
