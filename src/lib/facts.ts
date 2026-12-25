export const FIELD_KEYS = [
  "document_type",
  "subject",
  "sender",
  "recipient_name",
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
    amount_due: { type: "number", description: "Total amount payable now, in rupees" },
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
  if (key === "amount_due") return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
  return true;
}

function toBox(source: unknown): Fact["box"] {
  const s = source as { bbox_norm?: unknown; region_norm?: unknown } | undefined;
  const box = s?.bbox_norm ?? s?.region_norm;
  if (!Array.isArray(box) || box.length !== 4) return null;
  return box.every((n) => typeof n === "number" && n >= 0 && n <= 1) ? (box as Fact["box"]) : null;
}

/** Turns a Document AI Extract result into facts, marking anything doubtful for the user to check. */
export function toFacts(raw: { result?: unknown; annotations?: unknown }): Facts {
  const result = (raw.result ?? {}) as Record<string, unknown>;
  const annotations = (raw.annotations ?? {}) as Record<string, { confidence?: number; sources?: unknown[] }>;
  const facts = {} as Facts;
  for (const key of FIELD_KEYS) {
    const rawValue = result[key];
    const value = rawValue === null || rawValue === undefined ? "" : String(rawValue).trim();
    const confidence = Number(annotations[key]?.confidence ?? 0);
    const box = toBox(annotations[key]?.sources?.[0]);
    let status: FactStatus = "ok";
    if (!value) status = "missing";
    else if (!isValidValue(key, value) || confidence < MIN_CONFIDENCE) status = "check";
    else if (CRITICAL.includes(key) && !box) status = "check";
    facts[key] = { value: value || null, confidence, status, box };
  }
  return facts;
}

/** 2027-01-03 as "3 January 2027". */
export const dateInWords = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** 1840 as "₹1,840". */
export const inRupees = (amount: string) => `₹${Number(amount).toLocaleString("en-IN")}`;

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
