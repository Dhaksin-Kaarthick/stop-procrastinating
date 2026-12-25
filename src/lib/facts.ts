export const FIELD_KEYS = [
  "document_type",
  "subject",
  "sender",
  "recipient_name",
  "total_amount",
  "amount_paid",
  "payment_status",
  "amount_due",
  "due_date",
  "reference_number",
  "requested_action",
] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];

/** ok: read clearly. check: the user must confirm it. missing: not on the page. confirmed: the user confirmed it. */
export type FactStatus = "ok" | "check" | "missing" | "confirmed";

export interface Fact {
  value: string | null;
  confidence: number;
  status: FactStatus;
  /** [x1, y1, x2, y2], each 0 to 1 as a fraction of the page. */
  box: [number, number, number, number] | null;
}
export type Facts = Record<FieldKey, Fact>;

/** Getting one of these wrong can cost the user money or a deadline. */
export const CRITICAL: FieldKey[] = ["amount_due", "due_date", "reference_number"];

export const MONEY: FieldKey[] = ["total_amount", "amount_paid", "amount_due"];

export const CHOICES: Partial<Record<FieldKey, readonly string[]>> = {
  document_type: ["bill", "notice", "letter", "other"],
  payment_status: ["paid", "partly_paid", "unpaid"],
};

/** A location wider than this share of the page doesn't point at anything. */
export const MAX_PROOF_AREA = 0.15;

/** Provisional. To be set from the accuracy test. */
export const MIN_CONFIDENCE = 0.8;

export const EXTRACT_SCHEMA = {
  type: "object",
  properties: {
    document_type: {
      type: "string",
      enum: ["bill", "notice", "letter", "other"],
      description: "bill asks for payment; notice asks for a response or action; letter is other correspondence",
    },
    subject: { type: "string", description: "What the document is about, from its heading or subject line, such as: shortage of attendance" },
    sender: { type: "string", description: "Organisation or person who issued the document" },
    recipient_name: { type: "string", description: "Person the document is addressed to" },
    total_amount: { type: "number", description: "Final total of the bill in rupees, before taking off any payment. Use the figure in the total row" },
    amount_paid: { type: "number", description: "Amount already paid or given in advance, in rupees, including handwritten notes such as: Paid 5000" },
    payment_status: {
      type: "string",
      enum: ["paid", "partly_paid", "unpaid"],
      description: "paid if there is a PAID stamp or note for the full amount; partly_paid if only part or an advance was paid. Leave empty if the page doesn't say",
    },
    amount_due: { type: "number", description: "Balance still to be paid now, in rupees, after any payment or advance. Leave empty if it is fully paid" },
    due_date: { type: "string", description: "Last date to pay or respond, as YYYY-MM-DD. Not the issue date" },
    reference_number: { type: "string", description: "Bill, consumer, account or notice number, exactly as printed" },
    requested_action: { type: "string", description: "What the recipient is asked to do, in one short English sentence" },
  },
} as const;

export const EXTRACT_INSTRUCTIONS =
  "Read dates day first, as used in India. Leave a field empty if it is not printed. Do not work out or guess values.";

export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Is this value usable for this field at all, however it was obtained? */
export function isValidValue(key: FieldKey, value: string): boolean {
  if (!value.trim()) return false;
  if (key === "due_date") return isRealDate(value);
  const choices = CHOICES[key];
  if (choices) return choices.includes(value);
  if (MONEY.includes(key)) return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
  return true;
}

function toBox(source: unknown): Fact["box"] {
  const s = source as { bbox_norm?: unknown; region_norm?: unknown } | undefined;
  const box = s?.bbox_norm ?? s?.region_norm;
  if (!Array.isArray(box) || box.length !== 4) return null;
  if (!box.every((n) => typeof n === "number" && n >= 0 && n <= 1)) return null;
  const [x1, y1, x2, y2] = box as number[];
  return (x2 - x1) * (y2 - y1) <= MAX_PROOF_AREA ? [x1, y1, x2, y2] : null;
}

const NOTHING: Fact = { value: null, confidence: 0, status: "missing", box: null };

/** Checks that total, payment and balance agree. High confidence in one number doesn't mean it is the right one. */
function checkPayment(facts: Facts): void {
  const { total_amount, amount_paid, amount_due, payment_status } = facts;
  const amount = (fact: Fact) => (fact.value === null ? null : Number(fact.value));
  const total = amount(total_amount);
  const paid = amount(amount_paid);
  const due = amount(amount_due);

  if (payment_status.value === "paid" || (total !== null && paid !== null && paid >= total)) {
    const known = payment_status.value === "paid";
    const status = known && payment_status.status === "confirmed" ? "confirmed" : "check";
    facts.payment_status = { ...(known ? payment_status : amount_paid), value: "paid", status };
    facts.amount_due = NOTHING;
  } else if (total !== null && paid !== null) {
    const balance = Math.round((total - paid) * 100) / 100;
    if (due !== balance) facts.amount_due = { value: String(balance), confidence: 0, status: "check", box: null };
  } else if (due !== null && (paid !== null || payment_status.value === "partly_paid")) {
    facts.amount_due = { ...amount_due, status: "check" };
  } else if (due === null && total !== null) {
    // No payment is mentioned, so the whole total is owed. A part payment of an unknown amount needs the user.
    facts.amount_due = payment_status.value === "partly_paid" ? { ...total_amount, status: "check" } : { ...total_amount };
  }
}

/** Applies a correction from the user. Changing a payment detail works out the balance again. */
export function withEdit(facts: Facts, key: FieldKey, fact: Fact): Facts {
  const next = { ...facts, [key]: fact };
  const wholeTotalOwed = facts.amount_due.value === facts.total_amount.value && facts.amount_paid.value === null;
  if (key === "total_amount" && wholeTotalOwed) next.amount_due = NOTHING;
  if (["total_amount", "amount_paid", "payment_status"].includes(key)) checkPayment(next);
  return next;
}

/** Turns a Document AI Extract result into facts, marking anything doubtful for the user to check. */
export function toFacts(raw: { result?: unknown; annotations?: unknown }): Facts {
  const result = (raw.result ?? {}) as Record<string, unknown>;
  const annotations = (raw.annotations ?? {}) as Record<string, { confidence?: number; sources?: unknown[] }>;
  const facts = {} as Facts;
  for (const key of FIELD_KEYS) {
    const rawValue = result[key];
    const empty = rawValue === null || rawValue === undefined || (key === "amount_paid" && Number(rawValue) === 0);
    const value = empty ? "" : String(rawValue).trim();
    const confidence = Number(annotations[key]?.confidence ?? 0);
    const box = toBox(annotations[key]?.sources?.[0]);
    let status: FactStatus = "ok";
    if (!value) status = "missing";
    else if (!isValidValue(key, value) || confidence < MIN_CONFIDENCE) status = "check";
    else if ((CRITICAL.includes(key) || MONEY.includes(key)) && !box) status = "check";
    facts[key] = { value: value || null, confidence, status, box };
  }
  checkPayment(facts);
  return facts;
}

/** 2027-01-03 as "3 January 2027". */
export const dateInWords = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** 1840 as "₹1,840". */
export const inRupees = (amount: string) => `₹${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2 })}`;

export function emptyFacts(): Facts {
  return toFacts({});
}

/** Values that may be used in actions. Unconfirmed values come back as null. */
export function usable(facts: Facts, key: FieldKey): string | null {
  const fact = facts[key];
  return fact.status === "ok" || fact.status === "confirmed" ? fact.value : null;
}

/** Checks facts sent by the browser. Returns null if they are malformed. */
export function parseFacts(input: unknown): Facts | null {
  if (typeof input !== "object" || input === null) return null;
  const source = input as Record<string, Partial<Fact> | undefined>;
  const facts = {} as Facts;
  for (const key of FIELD_KEYS) {
    const fact = source[key];
    if (!fact || !["ok", "check", "missing", "confirmed"].includes(String(fact.status))) return null;
    if (fact.value !== null && (typeof fact.value !== "string" || fact.value.length > 500)) return null;
    let status = fact.status as FactStatus;
    if (fact.value === null) status = "missing";
    else if (status !== "missing" && !isValidValue(key, fact.value)) status = "check";
    facts[key] = { value: fact.value, status, confidence: Number(fact.confidence) || 0, box: null };
  }
  return facts;
}
