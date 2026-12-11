/**
 * A small, safe expression evaluator for answers such as "3x^2 - 2x + 1",
 * "(x+2)(x-5)" or "2(x + 1)". It supports numbers, one variable, + - * / ^,
 * parentheses and implicit multiplication. It never uses eval().
 */
type Token =
  | { t: "num"; v: number }
  | { t: "var" }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" }
  | { t: "(" }
  | { t: ")" };

const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
};

export function normalizeExpression(input: string): string {
  return input
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => SUPERSCRIPTS[c]).join("")}`)
    .replace(/[−–]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "");
}

function tokenize(text: string, variable: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i] as string;
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < text.length && /[0-9.]/.test(text[j] as string)) j++;
      const v = Number(text.slice(i, j));
      if (!Number.isFinite(v)) return null;
      tokens.push({ t: "num", v });
      i = j;
    } else if (c.toLowerCase() === variable.toLowerCase()) {
      tokens.push({ t: "var" });
      i++;
    } else if ("+-*/^".includes(c)) {
      tokens.push({ t: "op", v: c as "+" | "-" | "*" | "/" | "^" });
      i++;
    } else if (c === "(" || c === "[") {
      tokens.push({ t: "(" });
      i++;
    } else if (c === ")" || c === "]") {
      tokens.push({ t: ")" });
      i++;
    } else {
      return null;
    }
  }
  // Insert implicit multiplication: 2x, x(…), )(…), )x, 2(…
  const out: Token[] = [];
  for (const tok of tokens) {
    const prev = out[out.length - 1];
    const prevEnds = prev && (prev.t === "num" || prev.t === "var" || prev.t === ")");
    const curStarts = tok.t === "num" || tok.t === "var" || tok.t === "(";
    if (prevEnds && curStarts) out.push({ t: "op", v: "*" });
    out.push(tok);
  }
  return out;
}

export type Compiled = (x: number) => number;

/** Compiles an expression in one variable. Returns null if it cannot be parsed. */
export function compileExpression(input: string, variable = "x"): Compiled | null {
  const maybeTokens = tokenize(normalizeExpression(input), variable);
  if (!maybeTokens || maybeTokens.length === 0) return null;
  const tokens: Token[] = maybeTokens;
  let pos = 0;
  const peek = () => tokens[pos];
  type Node = (x: number) => number;

  function parseExpr(): Node | null {
    let left = parseTerm();
    if (!left) return null;
    for (;;) {
      const tok = peek();
      if (tok?.t === "op" && (tok.v === "+" || tok.v === "-")) {
        pos++;
        const right = parseTerm();
        if (!right) return null;
        const l: Node = left;
        left = tok.v === "+" ? (x) => l(x) + right(x) : (x) => l(x) - right(x);
      } else return left;
    }
  }
  function parseTerm(): Node | null {
    let left = parseUnary();
    if (!left) return null;
    for (;;) {
      const tok = peek();
      if (tok?.t === "op" && (tok.v === "*" || tok.v === "/")) {
        pos++;
        const right = parseUnary();
        if (!right) return null;
        const l: Node = left;
        left = tok.v === "*" ? (x) => l(x) * right(x) : (x) => l(x) / right(x);
      } else return left;
    }
  }
  function parseUnary(): Node | null {
    const tok = peek();
    if (tok?.t === "op" && (tok.v === "-" || tok.v === "+")) {
      pos++;
      const inner = parseUnary();
      if (!inner) return null;
      return tok.v === "-" ? (x) => -inner(x) : inner;
    }
    return parsePower();
  }
  function parsePower(): Node | null {
    const base = parseAtom();
    if (!base) return null;
    const tok = peek();
    if (tok?.t === "op" && tok.v === "^") {
      pos++;
      const exp = parseUnary();
      if (!exp) return null;
      return (x) => base(x) ** exp(x);
    }
    return base;
  }
  function parseAtom(): Node | null {
    const tok = tokens[pos++];
    if (!tok) return null;
    if (tok.t === "num") return () => tok.v;
    if (tok.t === "var") return (x) => x;
    if (tok.t === "(") {
      const inner = parseExpr();
      if (!inner || tokens[pos++]?.t !== ")") return null;
      return inner;
    }
    return null;
  }

  const tree = parseExpr();
  if (!tree || pos !== tokens.length) return null;
  return tree;
}

/** Evaluates an expression with no variable, e.g. "3 + 4 × 2". */
export function evaluateArithmetic(input: string): number | null {
  const fn = compileExpression(input, "\u0000");
  if (!fn) return null;
  const v = fn(0);
  return Number.isFinite(v) ? v : null;
}

const SAMPLE_POINTS = [-3.5, -2, -1, -0.5, 0, 0.75, 1, 2, 3.25, 5];

/** True when two expressions agree at every sample point (within floating-point tolerance). */
export function expressionsEqual(a: string, b: string, variable = "x"): boolean {
  const f = compileExpression(a, variable);
  const g = compileExpression(b, variable);
  if (!f || !g) return false;
  for (const x of SAMPLE_POINTS) {
    const fx = f(x);
    const gx = g(x);
    if (!Number.isFinite(fx) || !Number.isFinite(gx)) {
      if (Number.isFinite(fx) !== Number.isFinite(gx)) return false;
      continue;
    }
    if (Math.abs(fx - gx) > 1e-9 * Math.max(1, Math.abs(fx), Math.abs(gx))) return false;
  }
  return true;
}
