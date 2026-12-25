import type { Action } from "../src/lib/agent";
import type { Facts } from "../src/lib/facts";
import { TODAY, type Truth } from "./documents";

export const SCORED = ["amount_due", "due_date", "reference_number", "total_amount", "amount_paid", "payment_status", "document_type", "sender"] as const;
/** Mistakes in these cost money or miss a deadline. */
export const KEY_FIELDS: readonly Scored[] = ["amount_due", "due_date", "reference_number", "payment_status"];
export type Scored = (typeof SCORED)[number];

/**
 * right: correct, and nothing to confirm.
 * right-asked: correct, but the user had to confirm it.
 * wrong-asked: wrong, and the app asked the user to check it.
 * missed: on the page, but the app said it wasn't.
 * wrong-silent: wrong, with no warning. The worst outcome.
 */
export type Outcome = "right" | "right-asked" | "wrong-asked" | "missed" | "wrong-silent";

const clean = (value: string) => value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
function same(field: Scored, value: string | null, truth: string | null): boolean {
  if (field === "payment_status" && truth === null) return value === null || value === "unpaid";
  if (value === null || truth === null) return value === truth;
  if (field.includes("amount")) return Number(value) === Number(truth);
  return field === "due_date" ? value === truth : clean(value) === clean(truth);
}

export function judge(facts: Facts, truth: Truth, field: Scored): Outcome {
  const { value, status } = facts[field];
  const correct = same(field, value, truth[field]);
  if (status === "check") return correct ? "right-asked" : "wrong-asked";
  if (correct) return "right";
  return value === null ? "missed" : "wrong-silent";
}

/** What a careful user would send on: checked values are corrected, anything without a warning is left as it is. */
export function afterCarefulUser(facts: Facts, truth: Truth): Facts {
  const next = structuredClone(facts);
  for (const [key, fact] of Object.entries(next)) {
    if (fact.status !== "check") continue;
    const value = key in truth ? truth[key as Scored] : fact.value;
    Object.assign(fact, { value, status: value === null ? "missing" : "confirmed" });
  }
  // Fixing a payment detail also settles the balance, as it does on the screen.
  if (facts.amount_due.status !== "ok" && next.amount_due.value === null && truth.amount_due && next.total_amount.status === "confirmed") {
    next.amount_due = { value: truth.amount_due, status: "confirmed", confidence: 0, box: null };
  }
  return next;
}

/** Returns what is wrong with the prepared actions, or an empty list. */
export function judgeActions(actions: Action[], truth: Truth): string[] {
  const problems: string[] = [];
  const reminder = actions.find((a) => a.type === "reminder");
  const owed = truth.document_type === "bill" ? truth.amount_due !== null : true;
  const wantsReminder = truth.due_date !== null && truth.due_date >= TODAY && owed;
  if (wantsReminder && !reminder) problems.push("no reminder");
  if (!wantsReminder && reminder) problems.push("needless reminder");
  if (reminder?.type === "reminder" && reminder.date !== truth.due_date) problems.push("wrong reminder date");
  const reply = actions.some((a) => a.type === "reply");
  if (truth.document_type === "notice" && !reply) problems.push("no reply");
  if (truth.document_type !== "notice" && reply) problems.push("needless reply");
  if (truth.document_type !== "notice" && actions.some((a) => a.type === "question")) problems.push("needless question");
  return problems;
}
