import { toFacts } from "../src/lib/facts";

export const TODAY = "2026-12-25";
const box = { bbox_norm: [0.1, 0.1, 0.3, 0.2] };

export function rawBill(changes: Record<string, unknown> = {}, confidence: Record<string, number> = {}) {
  const result: Record<string, unknown> = {
    document_type: "bill",
    sender: "City Power",
    recipient_name: "Meena R",
    amount_due: 1840,
    due_date: "2027-01-03",
    reference_number: "CP-77120",
    requested_action: "Pay the bill",
    ...changes,
  };
  const annotations = Object.fromEntries(
    Object.keys(result).map((k) => [k, { confidence: confidence[k] ?? 0.95, sources: [box] as unknown[] }]),
  );
  return { result, annotations };
}
export const bill = (...args: Parameters<typeof rawBill>) => toFacts(rawBill(...args));
