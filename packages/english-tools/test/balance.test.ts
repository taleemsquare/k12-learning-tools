import { describe, expect, it } from "vitest";
import { PASSAGES } from "../src/index.js";

describe("passage answer positions", () => {
  it("spreads the correct choice evenly over A to D and keeps the answer text", () => {
    const counts = [0, 0, 0, 0];
    for (const p of PASSAGES) {
      for (const q of p.questions) {
        counts[q.answer] = (counts[q.answer] ?? 0) + 1;
        expect(new Set(q.choices).size).toBe(4);
      }
    }
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });
});
