// @vitest-environment happy-dom
import { act, createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GradeCheck, registerWidgets } from "../src/index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("hydration", () => {
  it("hydrates server markup without mismatches, then the widget appears", async () => {
    // The elements are not registered yet, exactly as in a real page load.
    expect(customElements.get("ts-grade-check")).toBeUndefined();
    const element = () =>
      createElement(GradeCheck, { grade: 5, subject: "math", accent: "#2563eb" }, "Loading");
    const host = document.createElement("div");
    host.innerHTML = renderToString(element());
    document.body.append(host);
    const errors: unknown[] = [];
    await act(async () => {
      hydrateRoot(host, element(), { onRecoverableError: (e) => errors.push(e) });
    });
    expect(errors).toEqual([]);
    expect(host.querySelector("ts-grade-check")?.textContent).toBe("Loading");
    await act(async () => registerWidgets());
    expect(customElements.get("ts-grade-check")).toBeDefined();
    const el = host.querySelector("ts-grade-check") as HTMLElement;
    expect(el.shadowRoot?.querySelector("h2")?.textContent).toContain("Grade 5 math grade check");
  });
});
