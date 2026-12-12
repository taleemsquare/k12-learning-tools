import { createRandom } from "@taleemsquare/math-engine";
import { define, html, TsElement } from "./base.js";

/** <ts-multiplication-table size="12"> An accessible times-table grid; hover or focus a cell to see the fact. */
export class MultiplicationTable extends TsElement {
  static override widgetName = "multiplication-table";
  static override get observedAttributes(): string[] {
    return [...TsElement.observedAttributes, "size"];
  }
  protected render(): void {
    const n = this.intAttr("size", 12, 5, 20);
    const nums = Array.from({ length: n }, (_, i) => i + 1);
    this.paint(
      html`<section class="card" aria-labelledby="mt-t"><h2 id="mt-t">Multiplication table</h2>
        <p class="sub">Hover over or tab to a square to see the fact. The row and column light up.</p>
        <p class="fact" role="status" aria-live="polite">Pick a square</p>
        <div class="wrap"><table class="grid"><caption class="sr">Multiplication table 1 to ${n}</caption>
          <thead><tr><th scope="col">×</th>${nums.map((c) => html`<th scope="col" data-c="${c}">${c}</th>`)}</tr></thead>
          <tbody>${nums.map((r) => html`<tr><th scope="row" data-r="${r}">${r}</th>${nums.map((c) => html`<td tabindex="0" data-r="${r}" data-c="${c}" aria-label="${r} times ${c} equals ${r * c}">${r * c}</td>`)}</tr>`)}</tbody>
        </table></div>${this.footer()}</section>`,
      `.wrap{overflow:auto} .grid{font-variant-numeric:tabular-nums;text-align:center} .grid th,.grid td{text-align:center;padding:6px;min-width:34px;border:1px solid var(--ts-line)} .grid thead th,.grid tbody th{background:var(--ts-soft)} .grid td{cursor:pointer} .grid .on{background:color-mix(in srgb,var(--ts-accent) 14%,transparent)} .grid .hit{background:var(--ts-accent);color:var(--ts-accent-ink);font-weight:700} .fact{font-size:1.3rem;font-weight:700;min-height:1.6em;margin:0 0 10px}`,
    );
    const fact = this.$(".fact") as HTMLElement;
    const light = (cell: HTMLElement) => {
      const r = cell.dataset.r;
      const c = cell.dataset.c;
      this.$$(".on,.hit").forEach((x) => x.classList.remove("on", "hit"));
      this.$$(`[data-r="${r}"]`).forEach((x) => x.classList.add("on"));
      this.$$(`[data-c="${c}"]`).forEach((x) => x.classList.add("on"));
      cell.classList.add("hit");
      fact.textContent = `${r} × ${c} = ${Number(r) * Number(c)}`;
    };
    this.$$("td").forEach((td) => {
      td.addEventListener("mouseenter", () => light(td));
      td.addEventListener("focus", () => light(td));
      td.addEventListener("click", () => light(td));
    });
  }
}

const STORE_KEY = "ts-multiplication-progress-v1";

interface Progress {
  [table: string]: { right: number; wrong: number };
}

function loadProgress(): Progress {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(STORE_KEY) ?? "{}") as Progress;
  } catch {
    return {};
  }
}

function saveProgress(p: Progress): void {
  try {
    globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(p));
  } catch {
    // Storage can be blocked (private mode, embedded iframes). Practice still works.
  }
}

/** Explains a wrong times-table answer with a strategy rather than just the answer. */
export function explainFact(a: number, b: number): string {
  // Use whichever factor has the easiest strategy; the other factor is y.
  const order = [0, 1, 10, 2, 5, 11, 9, 4];
  const x = order.find((k) => k === a || k === b) ?? Math.min(a, b);
  const y = x === a ? b : a;
  if (x === 0) return "Anything times 0 is 0.";
  if (x === 1) return `Anything times 1 stays the same: ${y}.`;
  if (x === 10) return `Times 10: put a zero on the end, ${y * 10}.`;
  if (x === 2) return `Times 2 is doubling: ${y} + ${y} = ${2 * y}.`;
  if (x === 5) return `Times 5 is half of times 10: ${y} × 10 = ${y * 10}, half is ${5 * y}.`;
  if (x === 11 && y <= 9) return `${y} × 11: write the digit twice, ${y}${y}.`;
  if (x === 9) return `Times 9 is times 10 minus one lot: ${y * 10} − ${y} = ${9 * y}.`;
  if (x === 4) return `Times 4 is double, then double again: ${y} → ${2 * y} → ${4 * y}.`;
  const [p, q] = a <= b ? [a, b] : [b, a];
  return `Use a fact you know: ${p} × ${q - 1} = ${p * (q - 1)}, then add one more ${p}: ${p * q}.`;
}

/**
 * <ts-multiplication-practice tables="2,3,4" count="20">
 * Times-tables practice with strategy hints. Progress is kept only in this
 * browser (localStorage) and can be cleared with the button.
 */
export class MultiplicationPractice extends TsElement {
  static override widgetName = "multiplication-practice";
  static override get observedAttributes(): string[] {
    return [...TsElement.observedAttributes, "tables", "count"];
  }
  private queue: Array<[number, number]> = [];
  private pos = 0;
  private score = 0;

  private tableList(): number[] {
    const list = this.attr("tables", "2,3,4,5,6,7,8,9,10,11,12")
      .split(",")
      .map((s) => Number.parseInt(s, 10))
      .filter((n) => n >= 0 && n <= 20);
    return list.length ? [...new Set(list)] : [2, 3, 4, 5];
  }

  protected render(): void {
    const tables = this.tableList();
    const progress = loadProgress();
    this.paint(
      html`<section class="card" aria-labelledby="mp-t"><h2 id="mp-t">Times tables practice</h2>
        <p class="sub">Pick the tables to practise. Your progress stays on this device only.</p>
        <fieldset class="tables"><legend class="sr">Tables</legend>${Array.from({ length: 11 }, (_, i) => i + 2).map((t) => html`<label class="pill"><input type="checkbox" value="${t}" ${tables.includes(t) ? "checked" : ""}> ${t}×</label>`)}</fieldset>
        <div class="actions"><button type="button" class="start">Start practice</button><button type="button" class="ghost clear">Clear my progress</button></div>
        <table class="stats"><thead><tr><th scope="col">Table</th><th scope="col">Right</th><th scope="col">To review</th></tr></thead><tbody>
          ${
            Object.keys(progress).length
              ? Object.entries(progress)
                  .sort((a, b) => Number(a[0]) - Number(b[0]))
                  .map(
                    ([t, v]) => html`<tr><td>${t}×</td><td>${v.right}</td><td>${v.wrong}</td></tr>`,
                  )
              : html`<tr><td colspan="3">No practice saved yet.</td></tr>`
          }
        </tbody></table>
        ${this.footer()}</section>`,
      `.tables{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px} .pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--ts-line);border-radius:999px;padding:8px 12px;font-weight:600;min-height:44px;margin:0} .pill input{width:auto;min-height:0} .stats{margin-top:16px}`,
    );
    (this.$(".start") as HTMLButtonElement).addEventListener("click", () => {
      const picked = this.$$(".tables input:checked").map((i) =>
        Number((i as HTMLInputElement).value),
      );
      this.begin(picked.length ? picked : tables);
    });
    (this.$(".clear") as HTMLButtonElement).addEventListener("click", () => {
      try {
        globalThis.localStorage?.removeItem(STORE_KEY);
      } catch {
        /* ignore */
      }
      this.render();
    });
  }

  private begin(tables: number[]): void {
    const rng = createRandom(Date.now() >>> 0);
    const count = this.intAttr("count", 20, 5, 100);
    this.queue = Array.from(
      { length: count },
      () => [rng.pick(tables), rng.int(1, 12)] as [number, number],
    );
    this.pos = 0;
    this.score = 0;
    this.ask();
  }

  private ask(): void {
    const item = this.queue[this.pos];
    if (!item) return this.done();
    const [a, b] = item;
    this.paint(
      html`<section class="card" aria-labelledby="mp-t"><h2 id="mp-t">Times tables practice</h2>
        <div class="meta"><span>${this.pos + 1} of ${this.queue.length}</span><span>${this.score} right</span></div>
        <div class="progress" aria-hidden="true"><span style="width:${(this.pos / this.queue.length) * 100}%"></span></div>
        <form novalidate><p class="prompt"><label for="mp-a">${a} × ${b} =</label></p>
        <input id="mp-a" inputmode="numeric" autocomplete="off" pattern="[0-9]*">
        <div class="actions"><button type="submit">Check</button><button type="button" class="ghost stop">Stop</button></div></form>
        <div class="fb" role="status" aria-live="polite"></div>${this.footer()}</section>`,
    );
    const input = this.$("#mp-a") as HTMLInputElement;
    input.focus({ preventScroll: true });
    let checked = false;
    (this.$(".stop") as HTMLButtonElement).addEventListener("click", () => this.done());
    (this.$("form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      if (checked) {
        this.pos++;
        return this.ask();
      }
      if (!input.value.trim()) return;
      checked = true;
      const right = Number(input.value.trim()) === a * b;
      const p = loadProgress();
      const key = String(a);
      p[key] = {
        right: (p[key]?.right ?? 0) + (right ? 1 : 0),
        wrong: (p[key]?.wrong ?? 0) + (right ? 0 : 1),
      };
      saveProgress(p);
      if (right) this.score++;
      (this.$(".fb") as HTMLElement).innerHTML = (
        right
          ? html`<p class="good">Correct! ${a} × ${b} = ${a * b}</p>`
          : html`<p class="bad">${a} × ${b} = ${a * b}</p><p>${explainFact(a, b)}</p>`
      ).value;
      (this.$('button[type="submit"]') as HTMLButtonElement).textContent = "Next";
    });
  }

  private done(): void {
    const total = Math.max(this.pos, 1);
    this.paint(html`<section class="card"><h2>Times tables practice</h2><p class="score big" role="status">${this.score} right</p>
      <p>${this.score / total >= 0.8 ? "Excellent! Try adding a harder table." : "Nice work. Practise the ones you missed again tomorrow."}</p>
      <div class="actions"><button type="button" class="again">Back to tables</button></div>${this.footer()}</section>`);
    (this.$(".again") as HTMLButtonElement).addEventListener("click", () => this.render());
  }
}

export function defineMultiplication(): void {
  define("ts-multiplication-table", MultiplicationTable);
  define("ts-multiplication-practice", MultiplicationPractice);
}
