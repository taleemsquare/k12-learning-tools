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

describe("tutoring help (opt-in) and the grade check", () => {
  const LABEL = "Book a free 45-minute assessment with a TaleemSquare teacher";

  /** Answers every question wrongly (so there are gaps) until the results screen shows. */
  function finishWrong(root: ShadowRoot, max = 60): void {
    for (let i = 0; i < max && !root.querySelector(".report"); i++) {
      const radio = root.querySelector('input[type="radio"]') as HTMLInputElement | null;
      if (radio) radio.checked = true;
      const text = root.querySelector(
        'input[name="a"]:not([type="radio"])',
      ) as HTMLInputElement | null;
      if (text) text.value = "zzz";
      submit(root);
    }
  }
  const tutoringLink = (root: ShadowRoot) =>
    root.querySelector("a.tutoring-link") as HTMLAnchorElement | null;

  it("grade check is registered and runs exactly 10 questions then shows a parent report", async () => {
    expect(WIDGETS.some((w) => w.tag === "ts-grade-check")).toBe(true);
    const el = await mount("ts-grade-check", { grade: "5", subject: "math", country: "US" });
    const root = shadow(el);
    expect(root.querySelector("h2")?.textContent).toContain("Grade 5 math grade check");
    (root.querySelector(".start") as HTMLButtonElement).click();
    expect(root.textContent).toContain("Question 1 of 10");
    let events = 0;
    el.addEventListener("ts-complete", () => events++);
    finishWrong(root);
    expect(events).toBe(1);
    expect(root.querySelector(".report")).not.toBeNull();
    expect(root.textContent).toContain("Free practice to try");
    expect(root.querySelectorAll("table tbody tr").length).toBeGreaterThan(0);
  });

  it("shows no tutoring link by default, in all three parent tools", async () => {
    for (const [tag, attrs] of [
      ["ts-grade-check", { grade: "4" }],
      ["ts-readiness-checker", { grade: "4" }],
    ] as const) {
      const el = await mount(tag, attrs);
      const root = shadow(el);
      if (tag === "ts-grade-check") (root.querySelector(".start") as HTMLButtonElement).click();
      else submit(root);
      finishWrong(root);
      expect(root.querySelector(".report"), tag).not.toBeNull();
      expect(tutoringLink(root), tag).toBeNull();
      expect(root.querySelector(".tutoring"), tag).toBeNull();
      // the only taleemsquare.com link left is the small brand attribution
      const hrefs = [...root.querySelectorAll("a")]
        .map((a) => a.getAttribute("href") ?? "")
        .filter((h) => h.includes("taleemsquare.com"));
      expect(
        hrefs.every(
          (h) => h.includes("utm_campaign=opensource_widgets") && !h.includes("assessment"),
        ),
        tag,
      ).toBe(true);
      expect(root.textContent).not.toContain(LABEL);
    }
    const sc = await mount("ts-support-checker");
    (shadow(sc).querySelector('input[name="homework"][value="3"]') as HTMLInputElement).checked =
      true;
    submit(shadow(sc));
    expect(tutoringLink(shadow(sc))).toBeNull();
    expect(shadow(sc).querySelector(".tutoring")).toBeNull();
    // tutoring-help="off" and unknown values stay off
    const off = await mount("ts-support-checker", { "tutoring-help": "true" });
    (shadow(off).querySelector('input[name="homework"][value="3"]') as HTMLInputElement).checked =
      true;
    submit(shadow(off));
    expect(tutoringLink(shadow(off))).toBeNull();
  });

  it("shows one labelled, nofollow, verified, UTM-tagged link when tutoring-help is on", async () => {
    const cases: Array<[string, Record<string, string>, string]> = [
      ["ts-grade-check", { grade: "5", subject: "math" }, "/free-math-assessment"],
      ["ts-grade-check", { grade: "3", subject: "english" }, "/online-reading-tutoring"],
      ["ts-readiness-checker", { grade: "4" }, "/free-math-assessment"],
      ["ts-support-checker", { subject: "math" }, "/free-math-assessment"],
    ];
    for (const [tag, attrs, path] of cases) {
      const el = await mount(tag, {
        ...attrs,
        "tutoring-help": "on",
        "utm-source": "github",
        "utm-campaign": "opensource_education",
        "utm-content": `demo_${tag.slice(3).replace(/-/g, "_")}`,
      });
      const root = shadow(el);
      if (tag === "ts-grade-check") (root.querySelector(".start") as HTMLButtonElement).click();
      else if (tag === "ts-readiness-checker") submit(root);
      if (tag === "ts-support-checker") {
        (root.querySelector('input[name="homework"][value="3"]') as HTMLInputElement).checked =
          true;
        submit(root);
      } else finishWrong(root);
      const a = tutoringLink(root);
      expect(a, tag).not.toBeNull();
      expect(a?.textContent).toBe(LABEL);
      expect(a?.getAttribute("rel")).toBe("nofollow noopener");
      expect(a?.getAttribute("target")).toBe("_blank");
      expect(root.querySelectorAll("a.tutoring-link").length).toBe(1);
      expect(root.querySelector(".tutoring")?.textContent).toContain("This link is optional");
      const u = new URL(a?.getAttribute("href") ?? "");
      expect(u.origin).toBe("https://taleemsquare.com");
      expect(u.pathname).toBe(path);
      expect(u.searchParams.get("utm_source")).toBe("github");
      expect(u.searchParams.get("utm_medium")).toBe("referral");
      expect(u.searchParams.get("utm_campaign")).toBe("opensource_education");
      expect(u.searchParams.get("utm_content")).toBe(`demo_${tag.slice(3).replace(/-/g, "_")}`);
      // nothing about the child or the answers in the URL
      expect([...u.searchParams.keys()].every((k) => k.startsWith("utm_"))).toBe(true);
      expect(u.search).not.toMatch(/zzz|score|answer|correct/i);
    }
  });

  it("uses safe defaults for tags and keeps attribution=off independent", async () => {
    const el = await mount("ts-support-checker", {
      "tutoring-help": "on",
      "utm-source": "Evil Source<script>",
    });
    const root = shadow(el);
    (root.querySelector('input[name="homework"][value="3"]') as HTMLInputElement).checked = true;
    submit(root);
    const u = new URL(tutoringLink(root)?.getAttribute("href") ?? "");
    expect(u.searchParams.get("utm_source")).toBe("evil_source_script");
    expect(u.searchParams.get("utm_content")).toBe("support_checker_results");
    el.setAttribute("attribution", "off");
    expect(shadow(el).querySelector(".attribution")).toBeNull();
    // re-rendering after the attribute change returns to the question screen and keeps tutoring-help configured
    expect(el.getAttribute("tutoring-help")).toBe("on");
  });

  it("downloaded parent report carries the same opt-in rule", async () => {
    const urls: string[] = [];
    const blobs: Blob[] = [];
    const orig = URL.createObjectURL;
    URL.createObjectURL = (b: Blob | MediaSource) => {
      blobs.push(b as Blob);
      urls.push("blob:x");
      return "blob:x";
    };
    try {
      for (const on of [false, true]) {
        const el = await mount("ts-grade-check", {
          grade: "5",
          ...(on ? { "tutoring-help": "on" } : {}),
        });
        const root = shadow(el);
        (root.querySelector(".start") as HTMLButtonElement).click();
        finishWrong(root);
        (root.querySelector(".report") as HTMLButtonElement).click();
        const text = await blobs[blobs.length - 1]?.text();
        expect(text).toContain("Next steps for parents");
        expect(text?.includes("Book a free 45-minute assessment")).toBe(on);
      }
    } finally {
      URL.createObjectURL = orig;
    }
  });
});

describe("framework use", () => {
  it("never shares an attribute name with a property or method of the element", async () => {
    // React 19 and Vue set a property instead of an attribute when the element has one with that name.
    const attributes = [
      "accent",
      "theme",
      "attribution",
      "tutoring-help",
      "utm-source",
      "utm-campaign",
      "utm-content",
      "country",
      "count",
      "difficulty",
      "seed",
      "mode",
      "heading",
      "topic",
      "topics",
      "grade",
      "activity",
      "variant",
      "passage",
      "set",
      "pairs",
      "size",
      "tables",
      "currency",
      "subject",
      "system",
      "a",
      "op",
      "b",
    ];
    for (const w of WIDGETS) {
      const el = document.createElement(w.tag);
      for (const attribute of attributes)
        expect(attribute in el, `${w.tag} ${attribute}`).toBe(false);
    }
  });
});
