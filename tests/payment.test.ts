import { expect, test } from "vitest";
import { runAgent } from "../src/lib/agent";
import { inRupees, isValidValue, toFacts, withEdit } from "../src/lib/facts";
import { checkReminder } from "../src/lib/guard";
import { bill, rawBill, TODAY } from "./helpers";

test("a part payment is taken off the total, and the balance must be checked", () => {
  const facts = bill({ amount_due: 35400, total_amount: 35400, amount_paid: 10000, payment_status: "partly_paid" });
  expect(facts.amount_due).toMatchObject({ value: "25400", status: "check", box: null });
});
test("a balance that adds up is trusted", () => {
  const facts = bill({ amount_due: 25400, total_amount: 35400, amount_paid: 10000 });
  expect(facts.amount_due).toMatchObject({ value: "25400", status: "ok" });
});
test("a payment with no total leaves the amount to be checked", () => {
  expect(bill({ amount_paid: 500 }).amount_due.status).toBe("check");
});
test("a paid bill owes nothing, but the user confirms that it is paid", () => {
  const facts = bill({ amount_due: 44.6, total_amount: 38.6, payment_status: "paid" });
  expect(facts.amount_due).toMatchObject({ value: null, status: "missing" });
  expect(facts.payment_status).toMatchObject({ value: "paid", status: "check" });
});
test("paying the whole total counts as paid", () => {
  const facts = bill({ amount_due: 500, total_amount: 500, amount_paid: 500 });
  expect(facts.payment_status).toMatchObject({ value: "paid", status: "check" });
  expect(facts.amount_due.value).toBeNull();
});
test("a part payment with no amount leaves the balance to be checked", () => {
  expect(bill({ payment_status: "partly_paid" }).amount_due.status).toBe("check");
});
test("proof that covers most of the page is not proof", () => {
  const raw = rawBill();
  raw.annotations.amount_due.sources = [{ bbox_norm: [0.08, 0.25, 0.99, 0.75] }];
  raw.annotations.sender.sources = raw.annotations.amount_due.sources;
  expect(toFacts(raw).amount_due).toMatchObject({ status: "check", box: null });
  expect(toFacts(raw).sender).toMatchObject({ status: "ok", box: null });
});
test("no reminder and no due date question for a paid bill", async () => {
  const facts = bill({ payment_status: "paid" });
  facts.payment_status.status = "confirmed";
  expect(checkReminder("2027-01-03", facts, TODAY)).toMatch(/already paid/);
  const chat = async () => ({ role: "assistant" as const, content: "Pay 5555." });
  expect((await runAgent({ chat, facts, request: "", today: TODAY })).explanation).toContain("already paid");
});
test("amounts show paise, and choices are limited", () => {
  expect(inRupees("44.6")).toBe("₹44.60");
  expect(inRupees("25400")).toBe("₹25,400");
  expect(isValidValue("payment_status", "maybe")).toBe(false);
  expect(isValidValue("amount_paid", "abc")).toBe(false);
});
const clothing = () => bill({ amount_due: 75400, total_amount: 75400, amount_paid: 10000, payment_status: "partly_paid" });
const confirmed = (value: string) => ({ value, confidence: 0, status: "confirmed" as const, box: null });

test("correcting the total updates the balance", () => {
  const facts = withEdit(clothing(), "total_amount", confirmed("35400"));
  expect(facts.total_amount.status).toBe("confirmed");
  expect(facts.amount_due).toMatchObject({ value: "25400", status: "check" });
});
test("confirming that a bill is paid sticks", () => {
  const facts = withEdit(bill({ payment_status: "paid" }), "payment_status", confirmed("paid"));
  expect(facts.payment_status.status).toBe("confirmed");
  expect(facts.amount_due.value).toBeNull();
});
test("saying a bill is not paid brings the total back as the balance", () => {
  const facts = withEdit(bill({ payment_status: "paid", total_amount: 1840 }), "payment_status", confirmed("unpaid"));
  expect(facts.amount_due).toMatchObject({ value: "1840", status: "ok" });
});
test("a balance the user confirmed stays when other details change", () => {
  const facts = withEdit(withEdit(clothing(), "amount_due", confirmed("25400")), "sender", confirmed("Cloth shop"));
  expect(facts.amount_due).toMatchObject({ value: "25400", status: "confirmed" });
});
test("a total with no sign of payment is the amount to pay, with the same proof", () => {
  const facts = bill({ amount_due: null, total_amount: 1840 });
  expect(facts.amount_due).toEqual(facts.total_amount);
  expect(facts.amount_due).toMatchObject({ value: "1840", status: "ok" });
});
test("a doubtful total makes the amount doubtful, and confirming it settles both", () => {
  const facts = bill({ amount_due: null, total_amount: 7540 }, { total_amount: 0.5 });
  expect(facts.amount_due.status).toBe("check");
  expect(withEdit(facts, "total_amount", confirmed("3540")).amount_due).toMatchObject({ value: "3540", status: "confirmed" });
});
test("a part payment of an unknown amount must be checked", () => {
  const facts = bill({ amount_due: null, total_amount: 500, payment_status: "partly_paid" });
  expect(facts.amount_due).toMatchObject({ value: "500", status: "check" });
});
