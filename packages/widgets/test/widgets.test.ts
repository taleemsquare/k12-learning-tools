// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from "vitest";
import { attributionUrl, defineAll, explainFact, WIDGETS } from "../src/index.js";

beforeAll(() => defineAll());

async function mount(tag: string, attrs: Record<string, string> = {}): Promise<HTMLElement> {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  await Promise.resolve();
  return el;
}
const shadow = (el: HTMLElement) => el.shadowRoot as ShadowRoot;
const submit = (root: ShadowRoot) =>
  (root.querySelector("form") as HTMLFormElement).dispatchEvent(
    new Event("submit", { cancelable: true }),
  );

describe("every widget", () => {
  it("is registered, renders a heading and has a nofollow attribution that can be turned off", async () => {
    for (const w of WIDGETS) {
      expect(customElements.get(w.tag), w.tag).toBeDefined();
      const el = await mount(w.tag);
      const root = shadow(el);
      expect(root.querySelector("h2")?.textContent?.length, w.tag).toBeGreaterThan(3);
      const link = root.querySelector(".attribution a") as HTMLAnchorElement;
      expect(link, w.tag).not.toBeNull();
      expect(link.getAttribute("rel")).toBe("nofollow noopener");
      expect(link.textContent).toBe("TaleemSquare");
      el.setAttribute("attribution", "off");
      expect(root.querySelector(".attribution"), w.tag).toBeNull();
      el.remove();
    }
  });
  it("labels every form control", async () => {
    for (const w of WIDGETS) {
      const el = await mount(w.tag);
      const root = shadow(el);
      for (const input of root.querySelectorAll(
        "input:not([type=radio]):not([type=checkbox]), select",
      )) {
        const id = input.getAttribute("id");
        const labelled =
          (id && root.querySelector(`label[for="${id}"]`)) ||
          input.closest("label") ||
          input.getAttribute("aria-label");
        expect(labelled, `${w.tag} ${input.outerHTML.slice(0, 60)}`).toBeTruthy();
      }
      el.remove();
    }
  });
});

describe("fraction calculator", () => {
  it("shows the answer and steps", async () => {
    const el = await mount("ts-fraction-calculator");
    submit(shadow(el));
    expect(shadow(el).querySelector(".big")?.textContent).toBe("11/12");
    expect(shadow(el).querySelectorAll(".steps li").length).toBeGreaterThan(1);
  });
  it("escapes user input in errors", async () => {
    const el = await mount("ts-fraction-calculator");
    (shadow(el).querySelector("input[name=a]") as HTMLInputElement).value = "<img src=x>";
    submit(shadow(el));
    expect(shadow(el).querySelector("img")).toBeNull();
    expect(shadow(el).querySelector(".error")).not.toBeNull();
  });
});

describe("practice quiz", () => {
  it("checks answers, shows solutions and finishes with a score", async () => {
    const el = await mount("ts-math-practice", {
      topic: "multiplication-facts",
      count: "3",
      seed: "fixed",
    });
    const root = shadow(el);
    for (let i = 0; i < 3; i++) {
      const prompt = root.querySelector(".prompt")?.textContent ?? "";
      const m = /(\d+|__) × (\d+|__) = (\?|\d+)/.exec(prompt)!;
      const answer =
        m[3] === "?" ? String(Number(m[1]) * Number(m[2])) : String(Number(m[3]) / Number(m[2]));
      (root.querySelector("#qa") as HTMLInputElement).value = answer;
      submit(root);
      expect(root.querySelector(".feedback")?.textContent).toContain("Correct");
      submit(root);
    }
    expect(root.querySelector(".score")?.textContent).toContain("3 out of 3");
  });
  it("reports unknown topics instead of breaking", async () => {
    const el = await mount("ts-math-practice", { topic: "not-a-topic" });
    expect(shadow(el).querySelector(".error")?.textContent).toContain("Unknown topic");
  });
  it("reading quiz shows the passage and choices", async () => {
    const el = await mount("ts-reading-quiz", { passage: "how-bees-help-plants" });
    expect(shadow(el).querySelector(".passage")?.textContent).toContain("pollen");
    expect(shadow(el).querySelectorAll(".choice").length).toBe(4);
  });
  it("daily challenge is the same all day", async () => {
    const a = await mount("ts-daily-challenge", { grade: "5" });
    const b = await mount("ts-daily-challenge", { grade: "5" });
    expect(shadow(a).querySelector(".prompt")?.textContent).toBe(
      shadow(b).querySelector(".prompt")?.textContent,
    );
  });
});

describe("tools", () => {
  it("study planner builds a plan", async () => {
    const el = await mount("ts-study-planner");
    submit(shadow(el));
    expect(shadow(el).querySelector(".week")).not.toBeNull();
  });
  it("support checker gives balanced guidance", async () => {
    const el = await mount("ts-support-checker");
    const root = shadow(el);
    (root.querySelector('input[name="homework"][value="0"]') as HTMLInputElement).checked = true;
    submit(root);
    expect(root.querySelector(".out")?.textContent).toContain("on track");
  });
  it("cost calculator uses entered prices only", async () => {
    const el = await mount("ts-tutoring-cost");
    submit(shadow(el));
    expect(shadow(el).querySelector(".out")?.textContent).toContain("$2000.00");
  });
  it("match game matches pairs", async () => {
    const el = await mount("ts-match-game", { set: "multiplication", pairs: "3" });
    const root = shadow(el);
    const left = root.querySelector('.tile[data-side="l"]') as HTMLButtonElement;
    const [a, b] = (left.dataset.v ?? "").split(" × ").map(Number);
    left.click();
    (
      root.querySelector(
        `.tile[data-side="r"][data-v="${(a as number) * (b as number)}"]`,
      ) as HTMLButtonElement
    ).click();
    expect(root.querySelector(".msg")?.textContent).toContain("matches");
  });
});

describe("helpers", () => {
  it("explains facts with strategies", () => {
    expect(explainFact(9, 7)).toContain("70 − 7 = 63");
    expect(explainFact(6, 7)).toContain("42");
  });
  it("tags attribution links without personal data", () => {
    const url = new URL(attributionUrl("fraction-calculator"));
    expect(url.searchParams.get("utm_source")).toBe("widget");
    expect([...url.searchParams.keys()].sort()).toEqual([
      "utm_campaign",
      "utm_content",
      "utm_medium",
      "utm_source",
    ]);
  });
});
