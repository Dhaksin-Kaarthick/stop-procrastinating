import { mkdirSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import { makeDocuments } from "./documents";
import { render } from "./render";

const seed = Number(process.env.SEED ?? 1);
test("draw the documents", async () => {
  const docs = makeDocuments(seed);
  const folder = `eval/set-${seed}`;
  mkdirSync(`${folder}/pages`, { recursive: true });
  await Promise.all(docs.map(async (doc) => writeFileSync(`${folder}/pages/${doc.id}.jpg`, await render(doc))));
  writeFileSync(`${folder}/answers.json`, `${JSON.stringify(Object.fromEntries(docs.map((d) => [d.id, d.truth])), null, 1)}\n`);
});
