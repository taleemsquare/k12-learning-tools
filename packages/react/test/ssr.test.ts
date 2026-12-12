import { createElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  COMPONENTS,
  FractionCalculator,
  GradeCheck,
  MathPractice,
  registerWidgets,
} from "../src/index.js";

describe("server rendering (no browser)", () => {
  it("runs where there is no DOM", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof HTMLElement).toBe("undefined");
    expect(typeof customElements).toBe("undefined");
  });

  it("renders every widget as its custom element tag", () => {
    const tags = Object.keys(COMPONENTS);
    expect(tags).toHaveLength(18);
    for (const [tag, Component] of Object.entries(COMPONENTS)) {
      const html = renderToString(createElement(Component as typeof FractionCalculator));
      expect(html, tag).toMatch(new RegExp(`^<${tag}[ >]`));
      expect(html, tag).toContain(`</${tag}>`);
    }
  });

  it("writes props as attributes", () => {
    const html = renderToStaticMarkup(
      createElement(FractionCalculator, {
        accent: "#2563eb",
        theme: "dark",
        a: "1/2",
        op: "×",
        b: "2/3",
        className: "mine",
        id: "calc",
      }),
    );
    expect(html).toContain('accent="#2563eb"');
    expect(html).toContain('theme="dark"');
    expect(html).toContain('a="1/2"');
    expect(html).toContain('op="×"');
    expect(html).toContain('b="2/3"');
    expect(html).toContain('class="mine"');
    expect(html).toContain('id="calc"');
  });

  it("keeps the footer and tutoring link off unless asked", () => {
    const plain = renderToStaticMarkup(createElement(GradeCheck, { grade: 5, subject: "math" }));
    expect(plain).toContain('grade="5"');
    expect(plain).toContain('subject="math"');
    expect(plain).not.toContain("tutoring-help");
    expect(plain).not.toContain("attribution");
    const off = renderToStaticMarkup(
      createElement(GradeCheck, {
        grade: 5,
        subject: "math",
        tutoringHelp: false,
        attribution: false,
      }),
    );
    expect(off).not.toContain("tutoring-help");
    expect(off).toContain('attribution="off"');
    const on = renderToStaticMarkup(
      createElement(GradeCheck, {
        grade: 5,
        subject: "math",
        tutoringHelp: true,
        utmSource: "my_school",
        country: "UK",
      }),
    );
    expect(on).toContain('tutoring-help="on"');
    expect(on).toContain('utm-source="my_school"');
    expect(on).toContain('country="UK"');
  });

  it("joins lists and leaves unset props out", () => {
    const html = renderToStaticMarkup(
      createElement(MathPractice, {
        topics: ["ratios", "unit-rate"],
        count: 8,
        seed: 12,
        difficulty: 3,
      }),
    );
    expect(html).toContain('topics="ratios,unit-rate"');
    expect(html).toContain('count="8"');
    expect(html).toContain('seed="12"');
    expect(html).toContain('difficulty="3"');
    expect(html).not.toContain("grade=");
    expect(html).not.toContain("topic=");
  });

  it("shows children as the fallback until the widget loads", () => {
    const html = renderToStaticMarkup(
      createElement(FractionCalculator, null, "Loading the calculator"),
    );
    expect(html).toContain("Loading the calculator</ts-fraction-calculator>");
  });

  it("does nothing on the server when asked to register the elements", async () => {
    await expect(registerWidgets()).resolves.toBeUndefined();
  });
});
