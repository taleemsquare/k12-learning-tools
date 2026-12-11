/** One line of a worked explanation. */
export interface Step {
  /** Plain-language explanation, written for a student or parent. */
  text: string;
  /** Optional working shown under the explanation, e.g. "3/4 + 1/6 = 9/12 + 2/12". */
  math?: string;
}

export interface CalcResult<T = string> {
  /** The answer as display text. */
  result: string;
  /** Machine-readable value when there is one. */
  value: T;
  steps: Step[];
}

export class CalculatorInputError extends Error {
  override name = "CalculatorInputError";
}

export function requireFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) throw new CalculatorInputError(`${label} must be a number`);
}

export function requirePositive(value: number, label: string): void {
  requireFinite(value, label);
  if (value <= 0) throw new CalculatorInputError(`${label} must be greater than zero`);
}
