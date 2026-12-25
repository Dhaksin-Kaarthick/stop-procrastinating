import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import { runAgent, type AgentResult } from "../src/lib/agent";
import { toFacts } from "../src/lib/facts";
import { chat } from "../src/lib/sarvam";
import { makeDocuments, TODAY, type Doc } from "./documents";
import { afterCarefulUser, judge, judgeActions, KEY_FIELDS, SCORED, type Outcome } from "./score";

process.loadEnvFile(".env");
const seed = Number(process.env.SEED ?? 1);
const folder = `eval/set-${seed}`;

/** Scores the saved readings, runs the agent on them, and writes report.md. Saved agent answers are reused; set FRESH=1 to run it again. */
test("score", async () => {
  const docs = makeDocuments(seed);
  const readings = JSON.parse(readFileSync(`${folder}/readings.json`, "utf8"));
  const read = docs.filter((doc) => !readings[doc.id].error);
  const facts = new Map(read.map((doc) => [doc.id, toFacts(readings[doc.id])]));

  const results = new Map<string, AgentResult | { error: string }>();
  const saved = `${folder}/agent.json`;
  if (!process.env.FRESH && existsSync(saved)) {
    for (const [id, result] of Object.entries(JSON.parse(readFileSync(saved, "utf8")))) results.set(id, result as AgentResult);
  }
  const queue = read.filter((doc) => !results.has(doc.id));
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let doc = queue.shift(); doc; doc = queue.shift()) {
        try {
          results.set(doc.id, await runAgent({ chat, facts: afterCarefulUser(facts.get(doc.id)!, doc.truth), request: "", today: TODAY }));
        } catch (error) {
          results.set(doc.id, { error: (error as Error).message });
        }
      }
    }),
  );
  const problems = (doc: Doc) => {
    const result = results.get(doc.id)!;
    return "error" in result ? [result.error] : judgeActions(result.actions, doc.truth);
  };

  const OUTCOMES: Outcome[] = ["right", "right-asked", "wrong-asked", "missed", "wrong-silent"];
  const count = (group: Doc[], fields: readonly (typeof SCORED)[number][], printed = false) => {
    const all = group.flatMap((doc) => fields.filter((field) => !printed || doc.truth[field] !== null).map((field) => judge(facts.get(doc.id)!, doc.truth, field)));
    return { total: all.length, of: (o: Outcome) => all.filter((x) => x === o).length };
  };
  const row = (name: string, group: Doc[], fields: readonly (typeof SCORED)[number][], printed = false) => {
    const c = count(group, fields, printed);
    const correct = c.of("right") + c.of("right-asked");
    return `| ${name} | ${c.total} | ${((100 * correct) / c.total).toFixed(1)}% | ${OUTCOMES.map(c.of).join(" | ")} |`;
  };
  const head = "| | Values | Correct | Right | Right, asked | Wrong, asked | Missed | **Wrong, no warning** |\n|---|---|---|---|---|---|---|---|";
  const done = read.filter((doc) => problems(doc).length === 0).length;
  const asked = read.filter((doc) => Object.values(facts.get(doc.id)!).some((fact) => fact.status === "check")).length;
  const mistakes = read.flatMap((doc) => [
    ...SCORED.map((field) => ({ field, outcome: judge(facts.get(doc.id)!, doc.truth, field) }))
      .filter(({ outcome }) => !outcome.startsWith("right"))
      .map(({ field, outcome }) => `| ${doc.id} | ${field} | ${doc.truth[field] ?? "(none)"} | ${facts.get(doc.id)![field].value ?? "(none)"} | ${outcome} |`),
    ...problems(doc).map((problem) => `| ${doc.id} | action | | | ${problem} |`),
  ]);
  const report = `# Accuracy report, set ${seed}

${docs.length} made-up documents, ${read.length} read. Agent actions fully right: **${done} of ${read.length}**. The user had to confirm something on ${asked} of them.

Key values are the amount to pay, due date, reference number and payment status.

${head}
${row("**Key values on the page**", read, KEY_FIELDS, true)}
${row("Key values, counting correct blanks", read, KEY_FIELDS)}
${row("All values", read, SCORED)}

## By value

${head}
${SCORED.map((field) => row(field, read, [field])).join("\n")}

## Key values by kind of page

${head}
${row("English, printed", read.filter((d) => d.lang === "en-IN" && !d.handwritten), KEY_FIELDS)}
${row("English, handwriting fonts", read.filter((d) => d.handwritten), KEY_FIELDS)}
${row("Tamil", read.filter((d) => d.lang === "ta-IN"), KEY_FIELDS)}
${row("Hindi", read.filter((d) => d.lang === "hi-IN"), KEY_FIELDS)}
${row("Clean", read.filter((d) => d.look === "clean"), KEY_FIELDS)}
${row("Tilted, blurred, small, dark or creased", read.filter((d) => d.look !== "clean"), KEY_FIELDS)}

## Every mistake

| Document | Value | On the page | App read | Result |
|---|---|---|---|---|
${mistakes.join("\n") || "| none | | | | |"}
`;
  writeFileSync(`${folder}/report.md`, report);
  writeFileSync(`${folder}/agent.json`, `${JSON.stringify(Object.fromEntries([...results].sort()), null, 1)}\n`);
});
