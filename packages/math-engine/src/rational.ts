/**
 * Exact rational numbers on safe JavaScript integers.
 *
 * Every value is kept in lowest terms with a positive denominator, so two equal
 * values always have the same representation. Operations throw a RangeError
 * instead of silently losing precision when a result leaves the safe-integer
 * range, which keeps generated answers trustworthy.
 */
export interface Rational {
  readonly n: number;
  readonly d: number;
}

function assertSafe(value: number, what: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${what} must be a safe integer, got ${value}`);
  }
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  const result = Math.abs((a / gcd(a, b)) * b);
  assertSafe(result, "lcm");
  return result;
}

/** Creates a rational in lowest terms. `rat(6, -8)` is `-3/4`. */
export function rat(n: number, d = 1): Rational {
  assertSafe(n, "numerator");
  assertSafe(d, "denominator");
  if (d === 0) throw new RangeError("denominator must not be zero");
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d) || 1;
  const num = (sign * n) / g;
  const den = Math.abs(d) / g;
  return { n: num === 0 ? 0 : num, d: den };
}

export const ZERO: Rational = rat(0);
export const ONE: Rational = rat(1);

export function add(a: Rational, b: Rational): Rational {
  const d = lcm(a.d, b.d);
  return rat(a.n * (d / a.d) + b.n * (d / b.d), d);
}

export function sub(a: Rational, b: Rational): Rational {
  return add(a, neg(b));
}

export function mul(a: Rational, b: Rational): Rational {
  const g1 = gcd(a.n, b.d) || 1;
  const g2 = gcd(b.n, a.d) || 1;
  return rat((a.n / g1) * (b.n / g2), (a.d / g2) * (b.d / g1));
}

export function div(a: Rational, b: Rational): Rational {
  if (b.n === 0) throw new RangeError("division by zero");
  return mul(a, rat(b.d, b.n));
}

export function neg(a: Rational): Rational {
  return rat(-a.n, a.d);
}

export function abs(a: Rational): Rational {
  return rat(Math.abs(a.n), a.d);
}

export function pow(a: Rational, exponent: number): Rational {
  if (!Number.isInteger(exponent)) throw new RangeError("exponent must be an integer");
  if (exponent < 0) return pow(div(ONE, a), -exponent);
  let result = ONE;
  for (let i = 0; i < exponent; i++) result = mul(result, a);
  return result;
}

export function compare(a: Rational, b: Rational): -1 | 0 | 1 {
  const diff = sub(a, b).n;
  return diff === 0 ? 0 : diff < 0 ? -1 : 1;
}

export function equals(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function isInteger(a: Rational): boolean {
  return a.d === 1;
}

export function toNumber(a: Rational): number {
  return a.n / a.d;
}

/** "3/4", "-5/2" or "7" for whole numbers. */
export function formatFraction(a: Rational): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

/** Mixed number: "2 1/4", "-1 1/2", "3/4" or "5". */
export function formatMixed(a: Rational): string {
  if (a.d === 1) return String(a.n);
  const whole = Math.trunc(a.n / a.d);
  if (whole === 0) return formatFraction(a);
  const rest = Math.abs(a.n) % a.d;
  return `${whole} ${rest}/${a.d}`;
}

/** True when the fraction has a terminating decimal (denominator only has 2s and 5s). */
export function isTerminating(a: Rational): boolean {
  let d = a.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

/**
 * Exact decimal string for terminating fractions ("0.375"); for repeating
 * fractions the value is rounded to `maxPlaces` places.
 */
export function formatDecimal(a: Rational, maxPlaces = 6): string {
  if (isTerminating(a)) {
    const negative = a.n < 0;
    let n = Math.abs(a.n);
    const whole = Math.floor(n / a.d);
    n %= a.d;
    let digits = "";
    while (n !== 0 && digits.length < 20) {
      n *= 10;
      digits += String(Math.floor(n / a.d));
      n %= a.d;
    }
    const text = digits ? `${whole}.${digits}` : String(whole);
    return negative && text !== "0" ? `-${text}` : text;
  }
  return trimDecimal(toNumber(a).toFixed(maxPlaces));
}

export function trimDecimal(text: string): string {
  if (!text.includes(".")) return text;
  const trimmed = text.replace(/0+$/, "").replace(/\.$/, "");
  return trimmed === "-0" ? "0" : trimmed;
}

/**
 * Parses "3/4", "-3/4", "1 1/2", "-2 3/5", "0.375", "-.5", "12" or "1,250".
 * Returns null when the text is not a number in one of those forms.
 */
export function parseRational(input: string): Rational | null {
  const text = input
    .trim()
    .replace(/[−–]/g, "-")
    .replace(/,(?=\d{3}\b)/g, "");
  let m = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (m) {
    const sign = m[1] === "-" ? -1 : 1;
    const whole = Number(m[2]);
    const num = Number(m[3]);
    const den = Number(m[4]);
    if (den === 0) return null;
    return rat(sign * (whole * den + num), den);
  }
  m = /^(-?\d+)\s*\/\s*(-?\d+)$/.exec(text);
  if (m) {
    const den = Number(m[2]);
    if (den === 0) return null;
    return rat(Number(m[1]), den);
  }
  m = /^(-?)(\d*)\.(\d+)$/.exec(text);
  if (m) {
    const sign = m[1] === "-" ? -1 : 1;
    const digits = m[3] ?? "";
    if (digits.length > 12) return null;
    const scale = 10 ** digits.length;
    return rat(sign * (Number(m[2] || "0") * scale + Number(digits)), scale);
  }
  m = /^-?\d+$/.exec(text);
  if (m) return rat(Number(text));
  return null;
}
