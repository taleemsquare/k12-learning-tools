/**
 * Shared base for the widgets: Shadow DOM, theming through CSS custom
 * properties, safe HTML templating and the optional attribution line.
 *
 * Privacy: widgets make no network requests, set no cookies and send no
 * analytics. Only <ts-multiplication-practice> stores anything (progress, in
 * this browser's localStorage), and it has a button to clear it.
 */

import type {
  Country,
  NextStepsSection,
  TutoringHelpOptions,
  TutoringLink,
} from "@taleemsquare/assessment";

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c] as string);
}

/** Marks a string as trusted HTML so `html` does not escape it. */
export class Raw {
  constructor(readonly value: string) {}
}
export const raw = (value: string) => new Raw(value);

/** Tagged template that escapes every interpolation unless it is Raw (or an array of Raw/strings). */
export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0] ?? "";
  values.forEach((v, i) => {
    if (v instanceof Raw) out += v.value;
    else if (Array.isArray(v))
      out += v.map((x) => (x instanceof Raw ? x.value : escapeHtml(x))).join("");
    else out += escapeHtml(v);
    out += strings[i + 1] ?? "";
  });
  return new Raw(out);
}

export const SITE = "https://taleemsquare.com/";

/** Attribution link: brand name only, nofollow, opens in a new tab, tagged for privacy-friendly referral counts. */
export function attributionUrl(widget: string): string {
  const u = new URL(SITE);
  u.searchParams.set("utm_source", "widget");
  u.searchParams.set("utm_medium", "referral");
  u.searchParams.set("utm_campaign", "opensource_widgets");
  u.searchParams.set("utm_content", widget);
  return u.toString();
}

const COUNTRIES: readonly Country[] = ["US", "UK", "CA", "AU", "AE"];

const BASE_CSS = `
:host { --ts-accent: #2563eb; --ts-accent-ink: #ffffff; --ts-ink: #132a46; --ts-muted: #52627a; --ts-surface: #ffffff; --ts-soft: #f1f5f9; --ts-line: #d8e0ea; --ts-good: #15803d; --ts-bad: #b91c1c; --ts-radius: 12px; --ts-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  display: block; font-family: var(--ts-font); color: var(--ts-ink); max-width: 100%; }
:host([theme="dark"]) { --ts-ink: #e8eef7; --ts-muted: #a3b2c7; --ts-surface: #0f1b2d; --ts-soft: #17263d; --ts-line: #2a3c58; --ts-good: #4ade80; --ts-bad: #f87171; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.card { background: var(--ts-surface); border: 1px solid var(--ts-line); border-radius: var(--ts-radius); padding: 20px; }
h2 { font-size: 1.15rem; margin: 0 0 4px; line-height: 1.3; }
.sub { color: var(--ts-muted); font-size: .9rem; margin: 0 0 16px; }
label { font-size: .85rem; font-weight: 600; display: block; margin-bottom: 4px; }
input, select { font: inherit; color: var(--ts-ink); background: var(--ts-surface); border: 1px solid var(--ts-line); border-radius: 8px; padding: 10px 12px; min-height: 44px; width: 100%; }
input:focus-visible, select:focus-visible, button:focus-visible, a:focus-visible { outline: 3px solid var(--ts-accent); outline-offset: 2px; }
.row { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); align-items: end; }
button { font: inherit; font-weight: 600; min-height: 44px; padding: 10px 18px; border-radius: 999px; border: 1px solid transparent; cursor: pointer; background: var(--ts-accent); color: var(--ts-accent-ink); transition: transform .12s ease, filter .12s ease; }
button:hover { transform: translateY(-1px); filter: brightness(1.05); }
button:active { transform: translateY(1px); }
button.ghost { background: transparent; color: var(--ts-ink); border-color: var(--ts-line); }
button[disabled] { opacity: .5; cursor: not-allowed; transform: none; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.result { margin-top: 16px; padding: 14px 16px; background: var(--ts-soft); border-radius: 10px; }
.big { font-size: 1.6rem; font-weight: 700; }
.steps { margin: 10px 0 0; padding-left: 1.2em; } .steps li { margin: 4px 0; }
.math { font-family: ui-monospace, "SF Mono", Menlo, monospace; background: var(--ts-surface); border: 1px solid var(--ts-line); padding: 1px 6px; border-radius: 6px; display: inline-block; margin-top: 2px; }
.good { color: var(--ts-good); font-weight: 700; } .bad { color: var(--ts-bad); font-weight: 700; }
.error { color: var(--ts-bad); font-size: .9rem; margin-top: 8px; }
.choices { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.choices button { background: var(--ts-surface); color: var(--ts-ink); border-color: var(--ts-line); border-radius: 10px; text-align: left; }
.choices button[aria-pressed="true"] { border-color: var(--ts-accent); box-shadow: inset 0 0 0 2px var(--ts-accent); }
.progress { height: 6px; background: var(--ts-soft); border-radius: 99px; overflow: hidden; margin: 8px 0 14px; }
.progress > span { display: block; height: 100%; background: var(--ts-accent); transition: width .3s ease; }
.meta { display: flex; justify-content: space-between; color: var(--ts-muted); font-size: .85rem; }
.prompt { font-size: 1.15rem; font-weight: 600; margin: 4px 0 14px; line-height: 1.45; white-space: pre-wrap; }
table { border-collapse: collapse; width: 100%; font-size: .9rem; } th, td { border-bottom: 1px solid var(--ts-line); padding: 6px 8px; text-align: left; }
.attribution { margin-top: 14px; font-size: .78rem; color: var(--ts-muted); text-align: right; }
.attribution a { color: inherit; }
.tutoring { margin-top: 16px; padding: 14px 16px; border: 1px dashed var(--ts-line); border-radius: 10px; }
.tutoring a { color: var(--ts-accent); font-weight: 600; } .tutoring p { margin: 6px 0 0; }
.practice { margin: 8px 0 0; padding-left: 1.2em; } .practice li { margin: 4px 0; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

export abstract class TsElement extends HTMLElement {
  /** Short ID used in the attribution link, e.g. "fraction-calculator". */
  static widgetName = "widget";
  static get observedAttributes(): string[] {
    return [
      "accent",
      "theme",
      "attribution",
      "tutoring-help",
      "utm-source",
      "utm-campaign",
      "utm-content",
      "country",
    ];
  }
  protected readonly root: ShadowRoot;
  private connected = false;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
  }

  connectedCallback(): void {
    this.connected = true;
    this.applyTheme();
    this.render();
  }

  attributeChangedCallback(): void {
    if (!this.connected) return;
    this.applyTheme();
    this.render();
  }

  protected applyTheme(): void {
    const accent = this.getAttribute("accent");
    if (accent && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(accent))
      this.style.setProperty("--ts-accent", accent);
  }

  protected attr(name: string, fallback: string): string {
    return this.getAttribute(name) ?? fallback;
  }

  protected intAttr(name: string, fallback: number, min: number, max: number): number {
    const v = Number.parseInt(this.getAttribute(name) ?? "", 10);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  }

  protected footer(): Raw {
    if (this.getAttribute("attribution") === "off") return raw("");
    const name = (this.constructor as typeof TsElement).widgetName;
    return html`<p class="attribution">Free learning tools by <a href="${attributionUrl(name)}" target="_blank" rel="nofollow noopener">TaleemSquare</a></p>`;
  }

  /**
   * Options for the optional tutoring link. OFF unless the embedder sets tutoring-help="on".
   * utm-source, utm-campaign and utm-content only change the campaign tags.
   */
  protected tutoringOptions(): TutoringHelpOptions {
    const name = (this.constructor as typeof TsElement).widgetName.replace(/-/g, "_");
    const country = (this.getAttribute("country") ?? "US").toUpperCase() as Country;
    return {
      enabled: this.getAttribute("tutoring-help") === "on",
      utmSource: this.getAttribute("utm-source") ?? "widget",
      utmMedium: "referral",
      utmCampaign: this.getAttribute("utm-campaign") ?? "opensource_widgets",
      utmContent: this.getAttribute("utm-content") ?? `${name}_results`,
      country: COUNTRIES.includes(country) ? country : "US",
    };
  }

  /** The labelled, nofollow tutoring link block, or nothing when tutoring help is off. */
  protected tutoringBlock(link: TutoringLink | null): Raw {
    if (!link) return raw("");
    return html`<div class="tutoring"><a class="tutoring-link" href="${link.url}" target="_blank" rel="${link.rel}">${link.label}</a><p class="sub">${link.disclosure}</p></div>`;
  }

  /** "Free practice to try" list for a next-steps section (empty when there are no gaps). */
  protected practiceBlock(section: NextStepsSection): Raw {
    if (!section.practice.length) return raw("");
    return html`<h3 style="font-size:1rem;margin:14px 0 4px">${section.practiceHeading}</h3><ul class="practice">${section.practice.map((p) => html`<li><a href="${p.url}" target="_blank" rel="noopener">${p.label}</a></li>`)}</ul>`;
  }

  protected paint(body: Raw, css = ""): void {
    this.root.innerHTML = `<style>${BASE_CSS}${css}</style>${body.value}`;
  }

  protected $(selector: string): HTMLElement | null {
    return this.root.querySelector(selector);
  }

  protected $$(selector: string): HTMLElement[] {
    return [...this.root.querySelectorAll<HTMLElement>(selector)];
  }

  protected abstract render(): void;
}

/** Defines a custom element once (safe to call when the script is loaded twice). */
export function define(name: string, ctor: CustomElementConstructor): void {
  if (typeof customElements !== "undefined" && !customElements.get(name))
    customElements.define(name, ctor);
}

/** Starts a file download in the browser. */
export function download(filename: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Opens printable HTML in a hidden iframe and prints it (no pop-ups). */
export function printHtml(documentHtml: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0";
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc) return;
  doc.open();
  doc.write(documentHtml);
  doc.close();
  setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  }, 250);
}

export function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
