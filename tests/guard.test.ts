import { expect, test } from "vitest";
import { checkReminder, findUnsupported, numbersIn } from "../src/lib/guard";
import { buildIcs } from "../src/lib/ics";
import { requestToEnglish, safeTranslate } from "../src/lib/translate";
import { bill, TODAY } from "./helpers";

const check = (text: string, facts = bill(), request = "") => findUnsupported(text, facts, request, TODAY);

test("numbers compare by value", () => {
  expect(numbersIn("₹1,840.00 on 03/01, 1,00,000")).toEqual(["1840", "3", "1", "100000"]);
});
test.each(["Pay ₹1,840 by 3 January 2027", "Ref CP-77120, due 03/01/2027", "Due January 3rd", "You may pay 1840.00"])(
  "supported: %s",
  (text) => expect(check(text)).toEqual([]),
);
test.each([
  ["Pay ₹1,480", "1480"],
  ["Due 3 February 2027", "3-feb"],
  ["Due 5 January 2027", "5"],
  ["Pay within 7 days", "7"],
])("unsupported: %s", (text, found) => expect(check(text)).toContain(found));
test("unconfirmed values are unsupported", () => {
  expect(check("Pay 1840", bill({}, { amount_due: 0.4 }))).toEqual(["1840"]);
});
test("numbers from the person's request are allowed", () => {
  expect(check("Leave for 2 days from 28 December", bill(), "2 days leave from 28 December")).toEqual([]);
});
test("reminders need the checked, upcoming due date", () => {
  expect(checkReminder("2027-01-03", bill(), TODAY)).toBeNull();
  expect(checkReminder("2027-01-04", bill(), TODAY)).toMatch(/checked due date/);
  expect(checkReminder("2026-12-01", bill({ due_date: "2026-12-01" }), TODAY)).toMatch(/passed/);
  expect(checkReminder("2026-12-25", bill({ due_date: "2026-12-25" }), TODAY)).toBeNull();
});
test("calendar file is all-day, escaped and folded", () => {
  const ics = buildIcs({ title: "Pay, now; please", date: "2026-12-31", notes: "மின் கட்டணம் ".repeat(12) }, "a@b", new Date("2026-12-25T10:00:00Z"));
  expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
  expect(ics).toContain("SUMMARY:Pay\\, now\\; please");
  expect(ics).toContain("DTSTAMP:20261225T100000Z");
  for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});
test("translation is dropped if a number changes or the call fails", async () => {
  expect(await safeTranslate("Pay 1840", "ta-IN", async () => "1,840 செலுத்தவும்")).toEqual({ text: "1,840 செலுத்தவும்", language: "ta-IN" });
  expect((await safeTranslate("Pay 1840", "ta-IN", async () => "1480 செலுத்தவும்")).language).toBe("en-IN");
  expect((await safeTranslate("Pay 1840", "hi-IN", async () => { throw new Error("down"); })).text).toBe("Pay 1840");
});
test("requests are translated only when needed, and only if the numbers hold", async () => {
  expect(await requestToEnglish("Leave on 28 December", async () => "x")).toBe("");
  expect(await requestToEnglish("டிசம்பர் 28", async () => "December 28")).toBe("December 28");
  expect(await requestToEnglish("டிசம்பர் 28", async () => "December 29")).toBe("");
});
