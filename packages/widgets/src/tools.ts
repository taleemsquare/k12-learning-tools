import {
  AssessmentSession,
  buildNextSteps,
  gradeCheck,
  gradeDiagnostic,
  SUPPORT_FORMATS,
  SUPPORT_QUESTIONS,
  supportChecker,
  tutoringBudget,
  tutoringCost,
  tutoringLinkFor,
} from "@taleemsquare/assessment";
import {
  createLearningPlan,
  planToCsv,
  planToIcs,
  SYSTEMS,
  type SystemId,
} from "@taleemsquare/curriculum";
import { getPassage, passageText } from "@taleemsquare/english-tools";
import { type Difficulty, TOPICS } from "@taleemsquare/math-engine";
import { renderReportHtml } from "@taleemsquare/report-generator";
import { createWorksheet, renderWorksheetHtml } from "@taleemsquare/worksheet-generator";
import { define, download, html, printHtml, TsElement } from "./base.js";

const gradeName = (g: number) => (g === 0 ? "K" : `Grade ${g}`);

/** <ts-worksheet-generator> Pick topics, questions and difficulty; print or download a PDF with answer key. */
export class WorksheetGenerator extends TsElement {
  static override widgetName = "worksheet-generator";
  protected render(): void {
    const byGrade = new Map<number, (typeof TOPICS)[number][]>();
    for (const t of TOPICS) {
      const g = t.grades[0];
      byGrade.set(g, [...(byGrade.get(g) ?? []), t]);
    }
    const selected = this.attr("topic", "add-unlike-fractions");
    this.paint(
      html`<section class="card" aria-labelledby="wg-t"><h2 id="wg-t">Math worksheet generator</h2>
      <p class="sub">Printable worksheets with an answer key and worked solutions. Every sheet has an ID so you can print it again.</p>
      <form novalidate>
        <div><label for="wg-topic">Topic</label><select id="wg-topic" name="topic">
          ${[...byGrade.entries()].sort((a, b) => a[0] - b[0]).map(([g, ts]) => html`<optgroup label="From ${gradeName(g)}">${ts.map((t) => html`<option value="${t.id}" ${t.id === selected ? "selected" : ""}>${t.title}</option>`)}</optgroup>`)}
        </select></div>
        <div class="row" style="margin-top:12px">
          <div><label for="wg-count">Questions</label><select id="wg-count" name="count">${[10, 15, 20, 30].map((n) => html`<option ${n === 20 ? "selected" : ""}>${n}</option>`)}</select></div>
          <div><label for="wg-diff">Difficulty</label><select id="wg-diff" name="difficulty"><option value="1">Easy</option><option value="2" selected>Medium</option><option value="3">Hard</option><option value="mixed">Mixed</option></select></div>
          <div><label for="wg-paper">Paper</label><select id="wg-paper" name="paper"><option value="letter">US Letter</option><option value="a4">A4</option></select></div>
        </div>
        <label class="check-row"><input type="checkbox" name="solutions" checked> Include worked solutions</label>
        <div class="actions"><button type="submit">Print worksheet</button><button type="button" class="ghost pdf">Download PDF</button></div>
      </form>
      <div class="out" role="status" aria-live="polite"></div>${this.footer()}</section>`,
      `.check-row{display:flex;gap:8px;align-items:center;font-weight:500;margin-top:12px} .check-row input{width:auto;min-height:0}`,
    );
    const form = this.$("form") as HTMLFormElement;
    const make = () => {
      const d = new FormData(form);
      const diff = String(d.get("difficulty"));
      const ws = createWorksheet({
        topics: [String(d.get("topic"))],
        count: Number(d.get("count")),
        difficulty: diff === "mixed" ? "mixed" : (Number(diff) as Difficulty),
      });
      return {
        ws,
        paper: String(d.get("paper")) as "letter" | "a4",
        solutions: d.get("solutions") === "on",
      };
    };
    const note = (id: string) => {
      (this.$(".out") as HTMLElement).innerHTML =
        html`<p class="sub" style="margin-top:12px">Worksheet ID: <strong>${id}</strong></p>`.value;
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const { ws, paper, solutions } = make();
      printHtml(renderWorksheetHtml(ws, { paper, includeSolutions: solutions }));
      note(ws.id);
    });
    (this.$(".pdf") as HTMLButtonElement).addEventListener("click", async () => {
      const { ws, paper, solutions } = make();
      const button = this.$(".pdf") as HTMLButtonElement;
      button.disabled = true;
      button.textContent = "Preparing PDF…";
      try {
        const { renderWorksheetPdf } = await import("@taleemsquare/worksheet-generator/pdf");
        const bytes = await renderWorksheetPdf(ws, { paper, includeSolutions: solutions });
        download(`worksheet-${ws.id}.pdf`, bytes as BlobPart, "application/pdf");
        note(ws.id);
      } finally {
        button.disabled = false;
        button.textContent = "Download PDF";
      }
    });
  }
}

/**
 * <ts-readiness-checker subject="math" grade="4"> A short skills check with a
 * parent-friendly result. Runs locally; no name or email is asked for.
 */
export class ReadinessChecker extends TsElement {
  static override widgetName = "readiness-checker";
  static override get observedAttributes(): string[] {
    return [...TsElement.observedAttributes, "grade", "subject"];
  }
  protected session: AssessmentSession | null = null;

  protected render(): void {
    const subject = this.attr("subject", "math") === "english" ? "english" : "math";
    const grade = this.intAttr("grade", 4, 0, 12);
    this.paint(html`<section class="card" aria-labelledby="rc-t"><h2 id="rc-t">${subject === "math" ? "Math" : "English"} skills check</h2>
      <p class="sub">About 12 questions. Shows strengths and what to practise next. Not a test or a diagnosis.</p>
      <form novalidate><div class="row"><div><label for="rc-g">Grade</label><select id="rc-g" name="grade">${Array.from({ length: 13 }, (_, g) => html`<option value="${g}" ${g === grade ? "selected" : ""}>${g === 0 ? "Kindergarten" : `Grade ${g}`}</option>`)}</select></div>
      <div><label for="rc-s">Subject</label><select id="rc-s" name="subject"><option value="math" ${subject === "math" ? "selected" : ""}>Math</option><option value="english" ${subject === "english" ? "selected" : ""}>English</option></select></div></div>
      <div class="actions"><button type="submit">Start the check</button></div></form>${this.footer()}</section>`);
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(e.target as HTMLFormElement);
      this.session = new AssessmentSession(
        gradeDiagnostic(
          d.get("subject") === "english" ? "english" : "math",
          Number(d.get("grade")),
          "short",
        ),
        Date.now(),
      );
      this.step();
    });
  }

  protected step(): void {
    const s = this.session;
    if (!s) return;
    const q = s.current();
    if (!q) return this.result();
    const passage = s.currentPassageId;
    this.paint(
      html`<section class="card" aria-labelledby="rc-t"><h2 id="rc-t">${s.blueprint.title}</h2>
      <div class="meta"><span>Question ${s.answered + 1} of ${s.total}</span></div>
      <div class="progress" aria-hidden="true"><span style="width:${(s.answered / s.total) * 100}%"></span></div>
      ${
        passage
          ? html`<details class="result" open><summary>Reading passage: ${getPassage(passage).title}</summary>${passageText(
              getPassage(passage),
            )
              .split(/\n\n+/)
              .map((para) => html`<p>${para}</p>`)}</details>`
          : ""
      }
      <form novalidate><p class="prompt">${q.prompt}</p>
      ${q.kind === "choice" ? html`<div class="choices">${(q.choices ?? []).map((c) => html`<label class="opt"><input type="radio" name="a" value="${c}"> ${c}</label>`)}</div>` : html`<label for="rc-a" class="sr">Your answer</label><input id="rc-a" name="a" autocomplete="off">`}
      <div class="actions"><button type="submit">Next</button><button type="button" class="ghost skip">I don't know yet</button></div></form>${this.footer()}</section>`,
      `.opt{display:flex;gap:8px;align-items:center;border:1px solid var(--ts-line);border-radius:10px;padding:10px 12px;font-weight:500;margin:0;min-height:44px} .opt input{width:auto;min-height:0}`,
    );
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const v = String(new FormData(e.target as HTMLFormElement).get("a") ?? "");
      if (!v.trim()) return;
      s.answer(v);
      this.step();
    });
    (this.$(".skip") as HTMLButtonElement).addEventListener("click", () => {
      s.skip();
      this.step();
    });
  }

  protected result(): void {
    const s = this.session;
    if (!s) return;
    const r = s.result();
    const help = this.tutoringOptions();
    const next = buildNextSteps(r, { tutoringHelp: help });
    const label: Record<string, string> = {
      secure: "Secure",
      developing: "Developing",
      "needs-practice": "Needs practice",
      "not-enough-evidence": "Not enough answers",
    };
    this.paint(html`<section class="card" aria-labelledby="rc-t"><h2 id="rc-t">${r.title}: results</h2>
      <p role="status"><strong>${r.totalCorrect} of ${r.totalAttempted}</strong> correct.</p>
      <table><thead><tr><th scope="col">Skill</th><th scope="col">Result</th></tr></thead><tbody>${r.skills.map((k) => html`<tr><td>${k.label}</td><td>${label[k.band]}</td></tr>`)}</tbody></table>
      <h2 style="margin-top:16px">Next steps</h2><ul>${r.nextSteps.map((n) => html`<li>${n}</li>`)}</ul>
      ${this.practiceBlock(next)}${this.tutoringBlock(next.tutoringLink)}
      <p class="sub">${r.disclaimer}</p>
      <div class="actions"><button type="button" class="report">Download parent report</button><button type="button" class="ghost again">Start again</button></div>${this.footer()}</section>`);
    (this.$(".report") as HTMLButtonElement).addEventListener("click", () =>
      download(
        "skills-check-report.html",
        renderReportHtml(r, { parentNextSteps: { tutoringHelp: help } }),
        "text/html",
      ),
    );
    (this.$(".again") as HTMLButtonElement).addEventListener("click", () => this.render());
    this.dispatchEvent(
      new CustomEvent("ts-complete", { detail: { result: r }, bubbles: true, composed: true }),
    );
  }
}

/**
 * <ts-grade-check grade="5" subject="math" country="US"> A 10-question grade-level skills check
 * with a parent report. `grade` is the US grade (K = 0); UK Year = grade + 1. Runs locally, asks for no
 * name or email. Add tutoring-help="on" to show the optional, labelled link to book a free assessment.
 */
export class GradeCheck extends ReadinessChecker {
  static override widgetName = "grade-check";
  protected override render(): void {
    const subject = this.attr("subject", "math") === "english" ? "english" : "math";
    const grade = this.intAttr("grade", 5, 0, 12);
    const name = grade === 0 ? "Kindergarten" : `Grade ${grade}`;
    this.paint(html`<section class="card" aria-labelledby="gc-t"><h2 id="gc-t">${name} ${subject === "math" ? "math" : "English"} grade check</h2>
      <p class="sub">10 questions on skills usually taught around ${name}, with a parent report at the end. Not a test or a diagnosis. Nothing is saved or sent.</p>
      <div class="actions"><button type="button" class="start">Start the grade check</button></div>${this.footer()}</section>`);
    (this.$(".start") as HTMLButtonElement).addEventListener("click", () => {
      this.session = new AssessmentSession(gradeCheck(subject, grade), Date.now());
      this.step();
    });
  }
}

/** <ts-study-planner system="us" grade="G4"> Weekly learning plan with CSV and calendar export. */
export class StudyPlanner extends TsElement {
  static override widgetName = "study-planner";
  protected render(): void {
    const sys = (
      this.attr("system", "us") in SYSTEMS ? this.attr("system", "us") : "us"
    ) as SystemId;
    const start = (() => {
      const d = new Date();
      d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
      return d.toISOString().slice(0, 10);
    })();
    this.paint(
      html`<section class="card" aria-labelledby="sp-t"><h2 id="sp-t">Study and homeschool planner</h2>
      <p class="sub">A week-by-week plan in a sensible order, with review weeks. A starting point, not an accredited curriculum.</p>
      <form novalidate><div class="row">
        <div><label for="sp-sys">School system</label><select id="sp-sys" name="system">${Object.values(SYSTEMS).map((s) => html`<option value="${s.id}" ${s.id === sys ? "selected" : ""}>${s.name}</option>`)}</select></div>
        <div><label for="sp-g">Grade or year</label><select id="sp-g" name="grade"></select></div>
        <div><label for="sp-sub">Subjects</label><select id="sp-sub" name="subjects"><option value="math,english">Math and English</option><option value="math">Math</option><option value="english">English</option></select></div>
      </div><div class="row" style="margin-top:12px">
        <div><label for="sp-w">Weeks</label><input id="sp-w" name="weeks" type="number" min="1" max="52" value="12"></div>
        <div><label for="sp-d">Days a week</label><input id="sp-d" name="days" type="number" min="1" max="7" value="4"></div>
        <div><label for="sp-m">Minutes a subject</label><input id="sp-m" name="minutes" type="number" min="10" max="120" step="5" value="30"></div>
        <div><label for="sp-s">Start date</label><input id="sp-s" name="start" type="date" value="${start}"></div>
      </div><div class="actions"><button type="submit">Make my plan</button></div></form>
      <div class="out"></div>${this.footer()}</section>`,
      `.week{margin-top:14px} .week h3{font-size:1rem;margin:0 0 6px}`,
    );
    const sysSel = this.$("#sp-sys") as HTMLSelectElement;
    const gradeSel = this.$("#sp-g") as HTMLSelectElement;
    const fillGrades = () => {
      const s = SYSTEMS[sysSel.value as SystemId];
      gradeSel.innerHTML = s.grades
        .filter((g) => g.usGradeByAge >= 0)
        .map((g) => html`<option value="${g.code}">${g.label}</option>`.value)
        .join("");
    };
    fillGrades();
    const wanted = this.getAttribute("grade");
    if (wanted) gradeSel.value = wanted;
    sysSel.addEventListener("change", fillGrades);
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(e.target as HTMLFormElement);
      const out = this.$(".out") as HTMLElement;
      try {
        const plan = createLearningPlan({
          system: String(d.get("system")) as SystemId,
          grade: String(d.get("grade")),
          subjects: String(d.get("subjects")).split(",") as Array<"math" | "english">,
          weeks: Number(d.get("weeks")),
          daysPerWeek: Number(d.get("days")),
          minutesPerSession: Number(d.get("minutes")),
          startDate: String(d.get("start")) || undefined,
        });
        out.innerHTML =
          html`<div class="result"><strong>${plan.title}</strong><p class="sub">${plan.disclaimer}</p>
          <div class="actions"><button type="button" class="csv">Download spreadsheet (CSV)</button><button type="button" class="ghost ics">Add to calendar (.ics)</button></div>
          ${plan.weeks.slice(0, 4).map((w) => html`<div class="week"><h3>Week ${w.week}${w.startDate ? ` (from ${w.startDate})` : ""}: ${w.focus}</h3><table><tbody>${w.sessions.map((s) => html`<tr><td>Day ${s.day}</td><td>${s.subject === "math" ? "Math" : "English"}</td><td>${s.topicTitle}</td><td>${s.activity}</td><td>${s.minutes} min</td></tr>`)}</tbody></table></div>`)}
          ${plan.weeks.length > 4 ? html`<p class="sub">The download has all ${plan.weeks.length} weeks.</p>` : ""}</div>`.value;
        (this.$(".csv") as HTMLButtonElement).addEventListener("click", () =>
          download("learning-plan.csv", planToCsv(plan), "text/csv"),
        );
        (this.$(".ics") as HTMLButtonElement).addEventListener("click", () =>
          download("learning-plan.ics", planToIcs(plan), "text/calendar"),
        );
      } catch (err) {
        out.innerHTML =
          html`<p class="error" role="alert">${err instanceof Error ? err.message : "Please check the options."}</p>`.value;
      }
    });
  }
}

/** <ts-support-checker subject="math"> "Does my child need extra support?" Balanced, free options first. */
export class SupportChecker extends TsElement {
  static override widgetName = "support-checker";
  protected render(): void {
    const subject = this.attr("subject", "math");
    this.paint(
      html`<section class="card" aria-labelledby="sc-t"><h2 id="sc-t">Does my child need extra ${subject} support?</h2>
      <p class="sub">Six quick questions for parents. Answers stay on this page.</p>
      <form novalidate>${SUPPORT_QUESTIONS.map((q, i) => html`<fieldset class="q"><legend>${i + 1}. ${q.question}</legend>${q.options.map((o, k) => html`<label class="opt"><input type="radio" name="${q.id}" value="${k}"> ${o.label}</label>`)}</fieldset>`)}
      <div class="actions"><button type="submit">See guidance</button></div></form><div class="out" role="status" aria-live="polite"></div>${this.footer()}</section>`,
      `.q{border:0;padding:0;margin:0 0 14px} .q legend{font-weight:600;margin-bottom:6px} .opt{display:flex;gap:8px;align-items:center;font-weight:500;margin:4px 0;min-height:36px} .opt input{width:auto;min-height:0}`,
    );
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(e.target as HTMLFormElement);
      const answers: Record<string, number> = {};
      for (const q of SUPPORT_QUESTIONS)
        if (d.get(q.id) !== null) answers[q.id] = Number(d.get(q.id));
      const out = this.$(".out") as HTMLElement;
      if (!Object.keys(answers).length) {
        out.innerHTML = html`<p class="error">Answer at least one question.</p>`.value;
        return;
      }
      const r = supportChecker(answers, subject);
      const link = tutoringLinkFor(
        {
          subject: subject === "english" ? "english" : "math",
          grade: this.intAttr("grade", 4, 0, 12),
        },
        this.tutoringOptions(),
      );
      out.innerHTML = html`<div class="result"><p class="big">${r.headline}</p><p>${r.summary}</p>
        <ul>${r.options.map((o) => html`<li><strong>${o.title}</strong> (${o.cost === "free" ? "free" : "cost varies"}): ${o.description}</li>`)}</ul>
        <p class="sub">${r.note}</p>${this.tutoringBlock(link)}</div>`.value;
    });
  }
}

/** <ts-tutoring-cost currency="$"> Cost calculator and budget planner using the prices you enter. */
export class TutoringCost extends TsElement {
  static override widgetName = "tutoring-cost";
  protected render(): void {
    const cur = this.attr("currency", "$").slice(0, 3);
    this.paint(html`<section class="card" aria-labelledby="tc-t"><h2 id="tc-t">Tutoring cost and budget calculator</h2>
      <p class="sub">Enter the prices you have been quoted. No prices are built in.</p>
      <form novalidate><div class="row">
        <div><label for="tc-p">Price per session (${cur})</label><input id="tc-p" name="price" type="number" min="0" step="0.5" value="25"></div>
        <div><label for="tc-n">Sessions a week</label><input id="tc-n" name="per" type="number" min="1" max="14" value="2"></div>
        <div><label for="tc-m">Minutes a session</label><input id="tc-m" name="min" type="number" min="15" max="180" step="5" value="45"></div>
        <div><label for="tc-w">Weeks a year</label><input id="tc-w" name="weeks" type="number" min="1" max="52" value="40"></div>
        <div><label for="tc-b">Monthly budget (${cur}, optional)</label><input id="tc-b" name="budget" type="number" min="0" step="5"></div>
      </div><div class="actions"><button type="submit">Calculate</button></div></form>
      <div class="out" role="status" aria-live="polite"></div>
      <details class="result"><summary>Compare support options</summary><table><thead><tr><th scope="col">Option</th><th scope="col">Good for</th><th scope="col">Watch out for</th></tr></thead><tbody>${SUPPORT_FORMATS.map((f) => html`<tr><td>${f.format}</td><td>${f.goodFor.join("; ")}</td><td>${f.watchOutFor.join("; ")}</td></tr>`)}</tbody></table></details>
      ${this.footer()}</section>`);
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(e.target as HTMLFormElement);
      const out = this.$(".out") as HTMLElement;
      try {
        const price = Number(d.get("price"));
        const c = tutoringCost({
          pricePerSession: price,
          sessionsPerWeek: Number(d.get("per")),
          minutesPerSession: Number(d.get("min")),
          weeksPerYear: Number(d.get("weeks")),
        });
        const budget = String(d.get("budget") ?? "").trim();
        const b =
          budget && price > 0
            ? tutoringBudget({ monthlyBudget: Number(budget), pricePerSession: price })
            : null;
        const m = (n: number) => `${cur}${n.toFixed(2)}`;
        out.innerHTML = html`<div class="result"><table><tbody>
          <tr><th scope="row">Per week</th><td>${m(c.perWeek)}</td></tr><tr><th scope="row">Per month (average)</th><td>${m(c.perMonth)}</td></tr>
          <tr><th scope="row">Per year</th><td>${m(c.perYear)}</td></tr><tr><th scope="row">Hourly rate</th><td>${m(c.perHour)}</td></tr></tbody></table>
          ${b ? html`<p><strong>Your budget covers about ${b.sessionsPerMonth} sessions a month (${b.sessionsPerWeek} a week).</strong> ${b.suggestion}</p>` : ""}
          <ul class="sub">${c.notes.map((n) => html`<li>${n}</li>`)}</ul></div>`.value;
      } catch (err) {
        out.innerHTML =
          html`<p class="error" role="alert">${err instanceof Error ? err.message : "Please check the numbers."}</p>`.value;
      }
    });
  }
}

export function defineTools(): void {
  define("ts-worksheet-generator", WorksheetGenerator);
  define("ts-readiness-checker", ReadinessChecker);
  define("ts-grade-check", GradeCheck);
  define("ts-study-planner", StudyPlanner);
  define("ts-support-checker", SupportChecker);
  define("ts-tutoring-cost", TutoringCost);
}
