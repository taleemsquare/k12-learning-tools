// iframe host: embed.html?w=ts-fraction-calculator&accent=%23ff6600&grade=4
// Only known widget tags and a fixed list of attributes are accepted from the URL.
import { WIDGETS } from "@taleemsquare/widgets";

const ALLOWED_ATTRS = [
  "accent",
  "theme",
  "attribution",
  "topic",
  "topics",
  "grade",
  "count",
  "difficulty",
  "activity",
  "variant",
  "passage",
  "set",
  "pairs",
  "tables",
  "subject",
  "system",
  "currency",
  "size",
  "mode",
  "heading",
  "country",
  "tutoring-help",
  "utm-source",
  "utm-campaign",
  "utm-content",
];
const params = new URLSearchParams(location.search);
const tag = params.get("w") ?? "ts-fraction-calculator";
const mount = document.getElementById("mount");

if (mount && WIDGETS.some((w) => w.tag === tag)) {
  const el = document.createElement(tag);
  for (const name of ALLOWED_ATTRS) {
    const value = params.get(name);
    if (value !== null && value.length <= 200) el.setAttribute(name, value);
  }
  mount.append(el);
  // Tell the parent page the height so it can size the iframe.
  const post = () =>
    parent.postMessage(
      { type: "ts-widget-height", height: document.documentElement.scrollHeight },
      "*",
    );
  new ResizeObserver(post).observe(document.body);
} else if (mount) {
  mount.textContent = "Unknown widget.";
}
