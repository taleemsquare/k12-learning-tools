import {
  type EnglishVariant,
  generateEnglishSet,
  getPassage,
  PASSAGES,
  passageQuestions,
  passagesForGrade,
  passageText,
} from "@taleemsquare/english-tools";
import {
  checkAnswer,
  type Difficulty,
  generateQuestionSet,
  hasTopic,
  type Question,
  seedFromString,
  topicsForGrade,
} from "@taleemsquare/math-engine";
import { define, html, raw, TsElement, todayKey } from "./base.js";

const QUIZ_CSS = `
.feedback { margin-top: 12px; min-height: 1.5em; }
.solution { margin-top: 10px; }
.passage { background: var(--ts-soft); border-radius: 10px; padding: 14px 16px; line-height: 1.6; max-height: 320px; overflow: auto; margin-bottom: 14px; }
.passage p { margin: 0 0 10px; }
.stars { letter-spacing: 2px; }
.score { font-size: 1.4rem; font-weight: 700; }
`;

/**
 * A short practice quiz. Subclasses decide which questions to ask.
 * Attributes: count, difficulty (1-3), seed, mode ("practice" | "game").
 */
export abstract class QuizElement extends TsElement {
  static override get observedAttributes(): string[] {
    return [
      ...TsElement.observedAttributes,
      "count",
      "difficulty",
      "seed",
      "mode",
      "topic",
      "topics",
      "grade",
      "activity",
      "variant",
      "passage",
    ];
  }
  protected questions: Question[] = [];
  protected index = 0;
  protected correct = 0;
  protected streak = 0;
  protected answered = false;
  protected abstract headingText(): string;
  protected abstract subtitle(): string;
  protected abstract build(seed: number, count: number, difficulty: Difficulty): Question[];
  protected passageHtml(): string {
    return "";
  }

  protected seedValue(): number {
    const s = this.getAttribute("seed");
    if (s) return seedFromString(s);
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] as number;
  }

  protected render(): void {
    const count = this.intAttr("count", 10, 1, 50);
    const difficulty = this.intAttr("difficulty", 2, 1, 3) as Difficulty;
    try {
      this.questions = this.build(this.seedValue(), count, difficulty);
    } catch (err) {
      this.paint(
        html`<section class="card"><h2>${this.headingText()}</h2><p class="error" role="alert">${err instanceof Error ? err.message : "This practice could not start."}</p>${this.footer()}</section>`,
      );
      return;
    }
    this.index = 0;
    this.correct = 0;
    this.streak = 0;
    this.show();
  }

  protected show(): void {
    const q = this.questions[this.index];
    if (!q) return this.finish();
    this.answered = false;
    const n = this.questions.length;
    const game = this.getAttribute("mode") === "game";
    const input =
      q.kind === "choice"
        ? html`<div class="choices" role="group" aria-label="Answer choices">${(q.choices ?? []).map((c) => html`<button type="button" class="choice" aria-pressed="false" data-value="${c}">${c}</button>`)}</div>`
        : html`<label for="qa" class="sr">Your answer</label><input id="qa" name="answer" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer">${q.hint ? html`<p class="sub" style="margin:6px 0 0">${q.hint}</p>` : ""}`;
    this.paint(
      html`<section class="card" aria-labelledby="qt">
        <h2 id="qt">${this.headingText()}</h2><p class="sub">${this.subtitle()}</p>
        <div class="meta"><span>Question ${this.index + 1} of ${n}</span><span>${game ? html`Streak: <strong>${this.streak}</strong>` : html`${this.correct} correct`}</span></div>
        <div class="progress" aria-hidden="true"><span style="width:${(this.index / n) * 100}%"></span></div>
        ${raw(this.passageHtml())}
        <form novalidate>
          <p class="prompt" id="qp">${q.prompt}</p>
          ${input}
          <div class="actions"><button type="submit" class="check">Check answer</button><button type="button" class="ghost skip">Show answer</button></div>
        </form>
        <div class="feedback" role="status" aria-live="polite"></div>
        ${this.footer()}
      </section>`,
      QUIZ_CSS,
    );
    const form = this.$("form") as HTMLFormElement;
    let picked = "";
    this.$$(".choice").forEach((b) =>
      b.addEventListener("click", () => {
        this.$$(".choice").forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        picked = b.dataset.value ?? "";
      }),
    );
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.answered) return this.next();
      const value =
        q.kind === "choice" ? picked : ((this.$("#qa") as HTMLInputElement | null)?.value ?? "");
      this.gradeAnswer(q, value, false);
    });
    (this.$(".skip") as HTMLButtonElement).addEventListener("click", () =>
      this.answered ? this.next() : this.gradeAnswer(q, "", true),
    );
    (this.$("#qa") as HTMLInputElement | null)?.focus({ preventScroll: true });
  }

  protected gradeAnswer(q: Question, value: string, revealed: boolean): void {
    const fb = this.$(".feedback") as HTMLElement;
    if (!revealed && !value.trim()) {
      fb.innerHTML = html`<span class="bad">Type or choose an answer first.</span>`.value;
      return;
    }
    const result = revealed
      ? { correct: false, feedback: "Here is the answer." }
      : checkAnswer(q, value);
    if (!revealed && !result.correct && "almost" in result && result.almost) {
      fb.innerHTML = html`<span class="bad">${result.feedback}</span>`.value;
      return;
    }
    this.answered = true;
    if (result.correct) {
      this.correct++;
      this.streak++;
    } else {
      this.streak = 0;
    }
    fb.innerHTML =
      html`<p class="${result.correct ? "good" : "bad"}">${result.correct ? "Correct!" : revealed ? "Answer:" : "Not quite."} ${result.correct ? "" : html`The answer is <strong>${q.answer}</strong>.`}</p>
      <details class="solution" ${result.correct ? "" : "open"}><summary>How to solve it</summary><ol class="steps">${q.solution.map((s) => html`<li>${s.text}${s.math ? html`<br><span class="math">${s.math}</span>` : ""}</li>`)}</ol></details>`.value;
    (this.$(".check") as HTMLButtonElement).textContent =
      this.index + 1 < this.questions.length ? "Next question" : "See my score";
    (this.$(".skip") as HTMLButtonElement).hidden = true;
    this.$$(".choice").forEach((b) => b.setAttribute("disabled", ""));
    (this.$(".check") as HTMLButtonElement).focus({ preventScroll: true });
  }

  protected next(): void {
    this.index++;
    this.show();
  }

  protected finish(): void {
    const n = this.questions.length;
    const pct = n ? Math.round((this.correct / n) * 100) : 0;
    const message =
      pct >= 80
        ? "Great work! You're ready for something harder."
        : pct >= 50
          ? "Good effort. A little more practice will make this secure."
          : "Keep going. Try the worked solutions, then practise again.";
    this.paint(
      html`<section class="card" aria-labelledby="qt"><h2 id="qt">${this.headingText()}</h2>
        <p class="score" role="status">${this.correct} out of ${n} (${pct}%)</p>
        <p>${message}</p>
        <div class="actions"><button type="button" class="again">Practise again</button></div>
        ${this.footer()}</section>`,
      QUIZ_CSS,
    );
    (this.$(".again") as HTMLButtonElement).addEventListener("click", () => {
      this.removeAttribute("seed");
      this.render();
    });
    this.dispatchEvent(
      new CustomEvent("ts-complete", {
        detail: { correct: this.correct, total: n },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

/** <ts-math-practice topic="add-unlike-fractions" count="10" difficulty="2"> (topic can be a comma list, or use grade="5") */
export class MathPractice extends QuizElement {
  static override widgetName = "math-practice";
  protected topicList(): string[] {
    const list = (this.getAttribute("topics") ?? this.getAttribute("topic") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length) {
      const bad = list.filter((t) => !hasTopic(t));
      if (bad.length) throw new Error(`Unknown topic: ${bad.join(", ")}`);
      return list;
    }
    const grade = this.intAttr("grade", 4, 0, 12);
    return topicsForGrade(grade).map((t) => t.id);
  }
  protected headingText(): string {
    return this.getAttribute("heading") ?? "Math practice";
  }
  protected subtitle(): string {
    return "Answer each question, then check the worked solution.";
  }
  protected build(seed: number, count: number, difficulty: Difficulty): Question[] {
    return generateQuestionSet({ topics: this.topicList(), count, seed, difficulty });
  }
}

/** <ts-algebra-practice count="10"> Equations, inequalities, expressions and factoring. */
export class AlgebraPractice extends MathPractice {
  static override widgetName = "algebra-practice";
  protected override topicList(): string[] {
    return [
      "one-step-equations",
      "two-step-equations",
      "multi-step-equations",
      "inequalities",
      "expand-binomials",
      "factor-quadratics",
    ];
  }
  protected override headingText(): string {
    return this.getAttribute("heading") ?? "Algebra practice";
  }
}

/** <ts-daily-challenge grade="5"> One new question each day, the same for everyone on that date. */
export class DailyChallenge extends MathPractice {
  static override widgetName = "daily-challenge";
  protected override seedValue(): number {
    return seedFromString(`daily:${todayKey()}:${this.getAttribute("grade") ?? "4"}`);
  }
  protected override headingText(): string {
    return this.getAttribute("heading") ?? "Daily math challenge";
  }
  protected override subtitle(): string {
    const g = this.intAttr("grade", 4, 0, 12);
    return `Today's question for ${g === 0 ? "Kindergarten" : `Grade ${g}`}. Come back tomorrow for a new one.`;
  }
  protected override build(seed: number, _count: number, difficulty: Difficulty): Question[] {
    return generateQuestionSet({ topics: this.topicList(), count: 1, seed, difficulty });
  }
}

/** <ts-english-practice activity="spelling" variant="en-GB"> Phonics, vocabulary, grammar or spelling. */
export class EnglishPractice extends QuizElement {
  static override widgetName = "english-practice";
  protected activities(): string[] {
    return (this.getAttribute("activity") ?? "grammar-usage")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  protected headingText(): string {
    return this.getAttribute("heading") ?? "English practice";
  }
  protected subtitle(): string {
    return "Choose an answer, then read why it is right.";
  }
  protected build(seed: number, count: number, difficulty: Difficulty): Question[] {
    const variant = (
      this.getAttribute("variant") === "en-GB" ? "en-GB" : "en-US"
    ) as EnglishVariant;
    return generateEnglishSet({ activities: this.activities(), count, seed, difficulty, variant });
  }
}

/** <ts-grammar-quiz> Grammar, punctuation and parts of speech. */
export class GrammarQuiz extends EnglishPractice {
  static override widgetName = "grammar-quiz";
  protected override activities(): string[] {
    return ["grammar-usage", "parts-of-speech"];
  }
  protected override headingText(): string {
    return this.getAttribute("heading") ?? "Grammar quiz";
  }
}

/** <ts-vocabulary-practice> Synonyms and antonyms. */
export class VocabularyPractice extends EnglishPractice {
  static override widgetName = "vocabulary-practice";
  protected override activities(): string[] {
    return ["synonyms", "antonyms"];
  }
  protected override headingText(): string {
    return this.getAttribute("heading") ?? "Vocabulary practice";
  }
}

/** <ts-reading-quiz passage="how-bees-help-plants" variant="en-US"> or grade="3" to pick a passage. */
export class ReadingQuiz extends QuizElement {
  static override widgetName = "reading-quiz";
  private passageId(): string {
    const id = this.getAttribute("passage");
    if (id) return getPassage(id).id;
    const list = passagesForGrade(this.intAttr("grade", 3, 0, 8));
    return (list[0] ?? PASSAGES[0])?.id as string;
  }
  private spelling(): EnglishVariant {
    return this.getAttribute("variant") === "en-GB" ? "en-GB" : "en-US";
  }
  protected headingText(): string {
    return `Reading: ${getPassage(this.passageId()).title}`;
  }
  protected subtitle(): string {
    return "Read the text, then answer the questions. You can scroll back to the text at any time.";
  }
  protected override passageHtml(): string {
    const text = passageText(getPassage(this.passageId()), this.spelling());
    return html`<div class="passage" tabindex="0" aria-label="Reading passage">${text.split(/\n\n+/).map((p) => html`<p>${p}</p>`)}</div>`
      .value;
  }
  protected build(): Question[] {
    return passageQuestions(getPassage(this.passageId()), this.spelling());
  }
}

export function definePractice(): void {
  define("ts-math-practice", MathPractice);
  define("ts-algebra-practice", AlgebraPractice);
  define("ts-daily-challenge", DailyChallenge);
  define("ts-english-practice", EnglishPractice);
  define("ts-grammar-quiz", GrammarQuiz);
  define("ts-vocabulary-practice", VocabularyPractice);
  define("ts-reading-quiz", ReadingQuiz);
}
