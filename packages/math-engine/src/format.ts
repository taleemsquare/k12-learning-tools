import { trimDecimal } from "./rational.js";

/** 12500 -> "12,500". Uses commas so output is the same in every locale. */
export function formatInt(n: number): string {
  const negative = n < 0;
  const digits = String(Math.abs(Math.trunc(n)));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${grouped}` : grouped;
}

/** Rounds half away from zero to `places` decimals and trims trailing zeros. */
export function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  const scaled = Math.abs(value) * factor;
  // Nudge by a few ulps so 1.005 rounds to 1.01 like a person would expect.
  const rounded = Math.round(scaled * (1 + 4 * Number.EPSILON)) / factor;
  return value < 0 ? -rounded : rounded;
}

export function formatNumber(value: number, places = 2): string {
  const r = roundTo(value, places);
  const [whole, frac] = r.toFixed(places).split(".");
  const text = frac ? `${formatInt(Number(whole))}.${frac}` : formatInt(Number(whole));
  const sign = r < 0 && !text.startsWith("-") ? "-" : "";
  return trimDecimal(sign + text);
}

/** Wraps negative numbers in brackets for use inside an expression: (-3). */
export function paren(n: number | string): string {
  const text = String(n);
  return text.startsWith("-") ? `(${text})` : text;
}

/** Formats a signed term for an expression: "+ 3", "− 3". */
export function signed(n: number): string {
  return n < 0 ? `− ${Math.abs(n)}` : `+ ${n}`;
}

/** Formats `coef·x` naturally: 1x -> x, -1x -> −x. */
export function term(coef: number, variable: string): string {
  if (coef === 1) return variable;
  if (coef === -1) return `−${variable}`;
  return `${coef < 0 ? "−" : ""}${Math.abs(coef)}${variable}`;
}
