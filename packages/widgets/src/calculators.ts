import {
  type CalcResult,
  CalculatorInputError,
  type FractionOp,
  fractionCalculator,
  percentChange,
  percentOf,
  simplifyFraction,
  whatPercent,
} from "@taleemsquare/math-engine";
import { define, html, type Raw, TsElement } from "./base.js";

function stepsHtml(result: CalcResult<unknown>): Raw {
  return html`<ol class="steps">${result.steps.map((s) => html`<li>${s.text}${s.math ? html`<br><span class="math">${s.math}</span>` : ""}</li>`)}</ol>`;
}

function resultHtml(result: CalcResult<unknown>, label: string): Raw {
  return html`<div class="result" role="status" aria-live="polite"><div>${label}</div><div class="big">${result.result}</div><details open><summary>Show the steps</summary>${stepsHtml(result)}</details></div>`;
}

/** <ts-fraction-calculator> Add, subtract, multiply, divide and simplify fractions, mixed numbers and decimals, with steps. */
export class FractionCalculator extends TsElement {
  static override widgetName = "fraction-calculator";
  protected render(): void {
    const id = (s: string) => `fc-${s}`;
    this.paint(html`<section class="card" aria-labelledby="${id("t")}">
      <h2 id="${id("t")}">Fraction calculator</h2>
      <p class="sub">Type fractions (3/4), mixed numbers (1 1/2) or decimals (0.5).</p>
      <form novalidate>
        <div class="row">
          <div><label for="${id("a")}">First number</label><input id="${id("a")}" name="a" inputmode="text" value="${this.attr("a", "3/4")}" autocomplete="off"></div>
          <div><label for="${id("op")}">Operation</label><select id="${id("op")}" name="op">
            ${(["+", "-", "×", "÷", "simplify"] as const).map((o) => html`<option value="${o}" ${o === this.attr("op", "+") ? "selected" : ""}>${o === "simplify" ? "simplify first number" : o}</option>`)}
          </select></div>
          <div><label for="${id("b")}">Second number</label><input id="${id("b")}" name="b" inputmode="text" value="${this.attr("b", "1/6")}" autocomplete="off"></div>
        </div>
        <div class="actions"><button type="submit">Calculate</button></div>
      </form>
      <div class="out"></div>
      ${this.footer()}
    </section>`);
    const form = this.$("form") as HTMLFormElement;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const out = this.$(".out") as HTMLElement;
      try {
        const op = String(data.get("op"));
        const r =
          op === "simplify"
            ? simplifyFraction(String(data.get("a")))
            : fractionCalculator(String(data.get("a")), op as FractionOp, String(data.get("b")));
        out.innerHTML = resultHtml(r, "Answer").value;
      } catch (err) {
        out.innerHTML =
          html`<p class="error" role="alert">${err instanceof CalculatorInputError ? err.message : "Please check the numbers."}</p>`.value;
      }
    });
  }
}

/** <ts-percentage-calculator> Percent of a number, what percent, and percent change, with steps. */
export class PercentageCalculator extends TsElement {
  static override widgetName = "percentage-calculator";
  protected render(): void {
    const modes = [
      { v: "of", label: "What is X% of Y?", a: "Percent (X)", b: "Number (Y)" },
      { v: "what", label: "X is what percent of Y?", a: "Part (X)", b: "Whole (Y)" },
      { v: "change", label: "Percent change from X to Y", a: "From (X)", b: "To (Y)" },
    ];
    const mode =
      modes.find((m) => m.v === this.attr("mode", "of")) ?? (modes[0] as (typeof modes)[number]);
    this.paint(html`<section class="card" aria-labelledby="pc-t">
      <h2 id="pc-t">Percentage calculator</h2>
      <p class="sub">Choose a question, enter two numbers and see the working.</p>
      <form novalidate>
        <div><label for="pc-mode">Question</label><select id="pc-mode" name="mode">${modes.map((m) => html`<option value="${m.v}" ${m.v === mode.v ? "selected" : ""}>${m.label}</option>`)}</select></div>
        <div class="row" style="margin-top:12px">
          <div><label for="pc-a" class="la">${mode.a}</label><input id="pc-a" name="a" inputmode="decimal" value="15"></div>
          <div><label for="pc-b" class="lb">${mode.b}</label><input id="pc-b" name="b" inputmode="decimal" value="80"></div>
        </div>
        <div class="actions"><button type="submit">Calculate</button></div>
      </form>
      <div class="out"></div>
      ${this.footer()}
    </section>`);
    const form = this.$("form") as HTMLFormElement;
    (this.$("#pc-mode") as HTMLSelectElement).addEventListener("change", (e) => {
      const m = modes.find((x) => x.v === (e.target as HTMLSelectElement).value);
      if (!m) return;
      (this.$(".la") as HTMLElement).textContent = m.a;
      (this.$(".lb") as HTMLElement).textContent = m.b;
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const a = Number(String(data.get("a")).replace(/,/g, ""));
      const b = Number(String(data.get("b")).replace(/,/g, ""));
      const out = this.$(".out") as HTMLElement;
      try {
        if (
          !Number.isFinite(a) ||
          !Number.isFinite(b) ||
          String(data.get("a")).trim() === "" ||
          String(data.get("b")).trim() === ""
        )
          throw new CalculatorInputError("Enter two numbers");
        const m = String(data.get("mode"));
        const r =
          m === "what" ? whatPercent(a, b) : m === "change" ? percentChange(a, b) : percentOf(a, b);
        out.innerHTML = resultHtml(r, "Answer").value;
      } catch (err) {
        out.innerHTML =
          html`<p class="error" role="alert">${err instanceof CalculatorInputError ? err.message : "Please check the numbers."}</p>`.value;
      }
    });
  }
}

export function defineCalculators(): void {
  define("ts-fraction-calculator", FractionCalculator);
  define("ts-percentage-calculator", PercentageCalculator);
}
