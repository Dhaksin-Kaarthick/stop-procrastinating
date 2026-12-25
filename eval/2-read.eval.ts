import { readFileSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import { getRawExtract, startExtract } from "../src/lib/sarvam";
import { makeDocuments } from "./documents";

process.loadEnvFile(".env");
const folder = `eval/set-${Number(process.env.SEED ?? 1)}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reads every page with Sarvam once (about ₹1 each) and keeps the results, so scoring can be repeated for free. */
test("read the documents", async () => {
  const docs = makeDocuments(Number(process.env.SEED ?? 1));
  const entries = await Promise.all(
    docs.map(async (doc, index) => {
      await wait(index * 1000); // Extract allows 30 new jobs a minute.
      const page = new Uint8Array(readFileSync(`${folder}/pages/${doc.id}.jpg`));
      try {
        const job = await startExtract(new File([page], "page.jpg", { type: "image/jpeg" }), doc.lang);
        for (let tries = 0; tries < 30; tries++) {
          await wait(4000);
          const raw = await getRawExtract(job);
          if (raw) return [doc.id, { result: raw.result, annotations: raw.annotations }];
        }
        return [doc.id, { error: "timed out" }];
      } catch (error) {
        return [doc.id, { error: (error as Error).message }];
      }
    }),
  );
  writeFileSync(`${folder}/readings.json`, `${JSON.stringify(Object.fromEntries(entries), null, 1)}\n`);
  console.log("errors:", entries.filter(([, r]) => "error" in (r as object)));
});
