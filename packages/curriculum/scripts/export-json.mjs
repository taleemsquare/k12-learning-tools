// Writes the dataset as plain JSON (data/curriculum.json) for people who do not use JavaScript.
import { mkdirSync, writeFileSync } from "node:fs";
import { DATASET_VERSION, placeTopic, SOURCES, SYSTEMS, TOPIC_MAP, UAE } from "../dist/index.js";

const systems = Object.keys(SYSTEMS);
const data = {
  name: "TaleemSquare K-12 curriculum map",
  version: DATASET_VERSION,
  licence: "CC BY 4.0 (data), MIT (code). Attribution: TaleemSquare (https://taleemsquare.com)",
  status:
    "Original mapping. Not an official curriculum document. Non-US placements are age-equivalent estimates.",
  systems: SYSTEMS,
  uae: UAE,
  topics: TOPIC_MAP.map((t) => ({
    ...t,
    placements: Object.fromEntries(systems.map((s) => [s, placeTopic(t.id, s)])),
  })),
  sources: SOURCES,
};
mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../data/curriculum.json", import.meta.url),
  `${JSON.stringify(data, null, 2)}\n`,
);
console.log(`curriculum.json: ${data.topics.length} topics, ${systems.length} systems`);
