// @vitest-environment happy-dom

import { WIDGETS } from "@taleemsquare/widgets";
import { act, type ComponentType, createElement, createRef } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  COMPONENTS,
  FractionCalculator,
  GradeCheck,
  MathPractice,
  ReadinessChecker,
  registerWidgets,
  TutoringCost,
} from "../src/index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(async () => {
  await registerWidgets();
});

const roots: Array<{ unmount(): void }> = [];
afterEach(async () => {
  await act(async () => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = "";
});

async function render(element: ReturnType<typeof createElement>): Promise<HTMLElement> {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  await act(async () => {
    root.render(element);
  });
  await act(async () => {
    await registerWidgets();
  });
  return host;
}
const shadow = (el: Element | null) => (el as HTMLElement).shadowRoot as ShadowRoot;

describe("client rendering", () => {
  it("covers all 18 widgets, and each one comes to life", async () => {
    expect(Object.keys(COMPONENTS).sort()).toEqual(WIDGETS.map((w) => w.tag).sort());
    for (const w of WIDGETS) {
      const Component = COMPONENTS[w.tag] as ComponentType<Record<string, unknown>>;
      const host = await render(createElement(Component, { attribution: false }));
      const el = host.querySelector(w.tag);
      expect(el, w.tag).not.toBeNull();
      expect(customElements.get(w.tag), w.tag).toBeDefined();
      expect(shadow(el).querySelector("h2")?.textContent?.length, w.tag).toBeGreaterThan(3);
      expect(shadow(el).querySelector(".attribution"), w.tag).toBeNull();
    }
  });

  it("shows the attribution by default and passes the accent", async () => {
    const host = await render(createElement(FractionCalculator, { accent: "#e11d48" }));
    const el = host.querySelector("ts-fraction-calculator") as HTMLElement;
    const link = shadow(el).querySelector(".attribution a");
    expect(link?.getAttribute("rel")).toBe("nofollow noopener");
    expect(el.style.getPropertyValue("--ts-accent")).toBe("#e11d48");
  });

  it("forwards refs to the element", async () => {
    const ref = createRef<HTMLElement>();
    const host = await render(createElement(FractionCalculator, { ref }));
    expect(ref.current).toBe(host.querySelector("ts-fraction-calculator"));
    expect(ref.current).toBeInstanceOf(
      customElements.get("ts-fraction-calculator") as CustomElementConstructor,
    );
    const calls: Array<HTMLElement | null> = [];
    await render(
      createElement(TutoringCost, {
        ref: (node: HTMLElement | null) => {
          calls.push(node);
        },
      }),
    );
    expect(calls[0]?.localName).toBe("ts-tutoring-cost");
  });

  it("applies prop changes, including ones the element only reads when created", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    roots.push(root);
    await act(async () => root.render(createElement(FractionCalculator, { a: "1/2", b: "1/3" })));
    await act(async () => registerWidgets());
    const input = () =>
      shadow(host.querySelector("ts-fraction-calculator")).querySelector<HTMLInputElement>(
        "input[name=a]",
      );
    expect(input()?.value).toBe("1/2");
    await act(async () => root.render(createElement(FractionCalculator, { a: "5/6", b: "1/3" })));
    expect(input()?.value).toBe("5/6");
    await act(async () => root.render(createElement(TutoringCost, { currency: "£" })));
    expect(shadow(host.querySelector("ts-tutoring-cost")).innerHTML).toContain("£");
  });

  it("turns ts-complete into onComplete and stops listening on unmount", async () => {
    const onComplete = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () =>
      root.render(createElement(MathPractice, { topic: "long-division", count: 3, onComplete })),
    );
    await act(async () => registerWidgets());
    const el = host.querySelector("ts-math-practice") as HTMLElement;
    el.dispatchEvent(
      new CustomEvent("ts-complete", {
        detail: { correct: 2, total: 3 },
        bubbles: true,
        composed: true,
      }),
    );
    expect(onComplete).toHaveBeenCalledTimes(1);
    const event = onComplete.mock.calls[0]?.[0] as CustomEvent<{ correct: number; total: number }>;
    expect(event.detail).toEqual({ correct: 2, total: 3 });
    await act(async () => root.unmount());
    el.dispatchEvent(new CustomEvent("ts-complete", { detail: { correct: 3, total: 3 } }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("uses the latest handler without re-subscribing", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    roots.push(root);
    await act(async () =>
      root.render(createElement(ReadinessChecker, { grade: 3, onComplete: first })),
    );
    await act(async () =>
      root.render(createElement(ReadinessChecker, { grade: 3, onComplete: second })),
    );
    host
      .querySelector("ts-readiness-checker")
      ?.dispatchEvent(new CustomEvent("ts-complete", { detail: { result: {} } }));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("fires onComplete when a real quiz is finished", async () => {
    const onComplete = vi.fn();
    const host = await render(
      createElement(MathPractice, {
        topic: "long-division",
        count: 1,
        seed: 4,
        attribution: false,
        onComplete,
      }),
    );
    const root = shadow(host.querySelector("ts-math-practice"));
    const form = root.querySelector("form") as HTMLFormElement;
    const input = root.querySelector<HTMLInputElement>("#qa");
    if (input) input.value = "0";
    else root.querySelector<HTMLElement>(".choice")?.click();
    for (let i = 0; i < 2; i++) {
      await act(async () => {
        form.dispatchEvent(new Event("submit", { cancelable: true }));
      });
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]?.[0].detail).toMatchObject({ total: 1 });
  });

  it("keeps the tutoring link off by default and on only when asked", async () => {
    const off = await render(createElement(GradeCheck, { grade: 5, subject: "math" }));
    expect(off.querySelector("ts-grade-check")?.hasAttribute("tutoring-help")).toBe(false);
    const on = await render(
      createElement(GradeCheck, { grade: 5, subject: "math", tutoringHelp: true }),
    );
    expect(on.querySelector("ts-grade-check")?.getAttribute("tutoring-help")).toBe("on");
    const falsy = await render(
      createElement(GradeCheck, { grade: 5, subject: "math", tutoringHelp: false }),
    );
    expect(falsy.querySelector("ts-grade-check")?.hasAttribute("tutoring-help")).toBe(false);
  });
});
