import { expect, test } from "vitest";
import { makeDocuments, type Truth } from "../eval/documents";
import { afterCarefulUser, judge, judgeActions } from "../eval/score";
import { bill } from "./helpers";

const truth: Truth = { document_type: "bill", sender: "City Power", total_amount: null, amount_paid: null, payment_status: null, amount_due: "1840", due_date: "2027-01-03", reference_number: "CP-77120" };
const reminder = { type: "reminder" as const, title: "Pay", date: "2027-01-03", notes: "Pay" };

test("each outcome is told apart", () => {
  expect(judge(bill(), truth, "amount_due")).toBe("right");
  expect(judge(bill({}, { amount_due: 0.5 }), truth, "amount_due")).toBe("right-asked");
  expect(judge(bill({ amount_due: 5 }, { amount_due: 0.5 }), truth, "amount_due")).toBe("wrong-asked");
  expect(judge(bill({ amount_due: 5 }), truth, "amount_due")).toBe("wrong-silent");
  expect(judge(bill({ amount_due: null }), truth, "amount_due")).toBe("missed");
  expect(judge(bill(), { ...truth, due_date: null }, "due_date")).toBe("wrong-silent");
  expect(judge(bill({ payment_status: "unpaid" }), truth, "payment_status")).toBe("right");
});
test("a careful user fixes only what the app asks about", () => {
  expect(afterCarefulUser(bill({ amount_due: 5 }, { amount_due: 0.5 }), truth).amount_due.value).toBe("1840");
  expect(afterCarefulUser(bill({ amount_due: 5 }), truth).amount_due.value).toBe("5");
});
test("actions are judged against what the document needs", () => {
  expect(judgeActions([reminder], truth)).toEqual([]);
  expect(judgeActions([], truth)).toEqual(["no reminder"]);
  expect(judgeActions([reminder], { ...truth, amount_due: null, payment_status: "paid" })).toEqual(["needless reminder"]);
  expect(judgeActions([{ ...reminder, date: "2027-01-04" }], truth)).toEqual(["wrong reminder date"]);
  expect(judgeActions([], { ...truth, due_date: "2026-12-23" })).toEqual([]);
  expect(judgeActions([reminder], { ...truth, document_type: "notice", amount_due: null })).toEqual(["no reply"]);
});
test("documents are repeatable and their amounts add up", () => {
  const docs = makeDocuments(1);
  expect(docs).toHaveLength(30);
  expect(makeDocuments(1)).toEqual(docs);
  expect(makeDocuments(2)[0].truth).not.toEqual(docs[0].truth);
  for (const { truth: t } of docs) {
    if (t.payment_status === "partly_paid") expect(Number(t.amount_paid) + Number(t.amount_due)).toBe(Number(t.total_amount));
  }
});
