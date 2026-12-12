import { ANTONYMS, SYNONYMS } from "@taleemsquare/english-tools";
import { createRandom, formatDecimal, formatFraction, rat } from "@taleemsquare/math-engine";
import { define, html, TsElement } from "./base.js";

type Pair = [string, string];

function fractionPairs(rng: ReturnType<typeof createRandom>, count: number): Pair[] {
  const pool: Pair[] = [];
  for (const d of [2, 4, 5, 8, 10, 20]) {
    for (let n = 1; n < d; n++) {
      const r = rat(n, d);
      if (r.d !== d) continue;
      pool.push([
        formatFraction(r),
        rng.chance(0.5) ? formatDecimal(r) : `${formatDecimal(rat(n * 100, d))}%`,
      ]);
    }
  }
  const seen = new Set<string>();
  return rng
    .shuffle(pool)
    .filter(([, b]) => {
      if (seen.has(b)) return false;
      seen.add(b);
      return true;
    })
    .slice(0, count);
}

function wordPairs(
  rng: ReturnType<typeof createRandom>,
  count: number,
  kind: "synonyms" | "antonyms",
): Pair[] {
  const list = kind === "synonyms" ? SYNONYMS : ANTONYMS;
  const seen = new Set<string>();
  return rng
    .shuffle(list.map((p) => [p.word, p.match] as Pair))
    .filter(([a, b]) => {
      if (seen.has(a) || seen.has(b)) return false;
      seen.add(a);
      seen.add(b);
      return true;
    })
    .slice(0, count);
}

function multiplicationPairs(rng: ReturnType<typeof createRandom>, count: number): Pair[] {
  const seen = new Set<number>();
  const out: Pair[] = [];
  while (out.length < count) {
    const a = rng.int(2, 12);
    const b = rng.int(2, 12);
    if (seen.has(a * b)) continue;
    seen.add(a * b);
    out.push([`${a} × ${b}`, String(a * b)]);
  }
  return out;
}

/**
 * <ts-match-game set="fractions|multiplication|synonyms|antonyms" pairs="6">
 * Tap a card on the left, then its match on the right. No timer, no ads, no
 * points to buy: just matching.
 */
export class MatchGame extends TsElement {
  static override widgetName = "match-game";
  static override get observedAttributes(): string[] {
    return [...TsElement.observedAttributes, "set", "pairs"];
  }
  private matchPairs: Pair[] = [];
  private left: string[] = [];
  private right: string[] = [];
  private picked: string | null = null;
  private matched = new Set<string>();
  private tries = 0;

  protected render(): void {
    const set = this.attr("set", "fractions");
    const count = this.intAttr("pairs", 6, 3, 10);
    const rng = createRandom(Date.now() >>> 0);
    this.matchPairs =
      set === "multiplication"
        ? multiplicationPairs(rng, count)
        : set === "synonyms" || set === "antonyms"
          ? wordPairs(rng, count, set)
          : fractionPairs(rng, count);
    this.left = rng.shuffle(this.matchPairs.map((p) => p[0]));
    this.right = rng.shuffle(this.matchPairs.map((p) => p[1]));
    this.picked = null;
    this.matched.clear();
    this.tries = 0;
    this.draw();
  }

  private headingText(): string {
    const set = this.attr("set", "fractions");
    return set === "multiplication"
      ? "Match the times-table facts"
      : set === "synonyms"
        ? "Match words with similar meanings"
        : set === "antonyms"
          ? "Match the opposites"
          : "Match fractions, decimals and percents";
  }

  private draw(message = ""): void {
    const done = this.matched.size === this.matchPairs.length;
    const card = (v: string, side: "l" | "r") => {
      const isMatched =
        side === "l"
          ? this.matched.has(v)
          : this.matchPairs.some((p) => p[1] === v && this.matched.has(p[0]));
      return html`<button type="button" class="tile ${isMatched ? "done" : ""}" data-side="${side}" data-v="${v}" aria-pressed="${this.picked === v && side === "l" ? "true" : "false"}" ${isMatched ? "disabled" : ""}>${v}</button>`;
    };
    this.paint(
      html`<section class="card" aria-labelledby="mg-t"><h2 id="mg-t">${this.headingText()}</h2>
        <p class="sub">Choose a card on the left, then its match on the right.</p>
        <div class="board"><div class="col">${this.left.map((v) => card(v, "l"))}</div><div class="col">${this.right.map((v) => card(v, "r"))}</div></div>
        <p class="msg" role="status" aria-live="polite">${done ? `All matched in ${this.tries} tries!` : message}</p>
        <div class="actions"><button type="button" class="ghost again">${done ? "Play again" : "New cards"}</button></div>${this.footer()}</section>`,
      `.board{display:grid;grid-template-columns:1fr 1fr;gap:12px} .col{display:grid;gap:8px} .tile{background:var(--ts-surface);color:var(--ts-ink);border:1px solid var(--ts-line);border-radius:10px;font-size:1.05rem} .tile[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--ts-accent);border-color:var(--ts-accent)} .tile.done{background:var(--ts-soft);color:var(--ts-good);opacity:1} .msg{min-height:1.5em;font-weight:600}`,
    );
    this.$$(".tile").forEach((b) =>
      b.addEventListener("click", () => this.pick(b.dataset.side as "l" | "r", b.dataset.v ?? "")),
    );
    (this.$(".again") as HTMLButtonElement).addEventListener("click", () => this.render());
  }

  private pick(side: "l" | "r", value: string): void {
    if (side === "l") {
      this.picked = value;
      return this.draw();
    }
    if (!this.picked) return this.draw("Pick a card on the left first.");
    this.tries++;
    const pair = this.matchPairs.find((p) => p[0] === this.picked);
    if (pair && pair[1] === value) {
      this.matched.add(pair[0]);
      this.picked = null;
      return this.draw(`Yes! ${pair[0]} matches ${pair[1]}.`);
    }
    this.draw("Not a match. Try another card.");
  }
}

export function defineGames(): void {
  define("ts-match-game", MatchGame);
}
