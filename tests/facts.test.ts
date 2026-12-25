import { expect, test } from "vitest";
import { emptyFacts, parseFacts, toFacts, usable } from "../src/lib/facts";
import { bill, rawBill } from "./helpers";

test("clear values are ok and keep their place on the page", () => {
  expect(bill().amount_due).toEqual({ value: "1840", confidence: 0.95, status: "ok", box: [0.1, 0.1, 0.3, 0.2] });
});
test("low confidence must be checked and can't be used", () => {
  const facts = bill({}, { amount_due: 0.5 });
  expect(facts.amount_due.status).toBe("check");
  expect(usable(facts, "amount_due")).toBeNull();
});
test("a critical value with no location must be checked", () => {
  const raw = rawBill();
  raw.annotations.due_date.sources = [];
  expect(toFacts(raw).due_date.status).toBe("check");
});
test.each(["03/01/2027", "2027-02-30", "soon"])("date %s must be checked", (due_date) => {
  expect(bill({ due_date }).due_date.status).toBe("check");
});
test.each([0, -5])("amount %s must be checked", (amount_due) => {
  expect(bill({ amount_due }).amount_due.status).toBe("check");
});
test("absent values are missing", () => {
  expect(bill({ amount_due: null }).amount_due.status).toBe("missing");
  expect(emptyFacts().sender.status).toBe("missing");
});
test("the wider region is used when there is no exact box", () => {
  const raw = rawBill();
  raw.annotations.amount_due.sources = [{ region_norm: [0, 0, 1, 0.1] }];
  expect(toFacts(raw).amount_due.box).toEqual([0, 0, 1, 0.1]);
});
test("facts from the browser are validated again", () => {
  const facts = bill();
  facts.due_date = { ...facts.due_date, value: "2027-13-40", status: "confirmed" };
  expect(parseFacts(facts)!.due_date.status).toBe("check");
  expect(parseFacts({ sender: 1 })).toBeNull();
  expect(parseFacts(null)).toBeNull();
});
