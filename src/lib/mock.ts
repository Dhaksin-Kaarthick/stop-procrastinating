/** Made-up data for working on the screen without a key. Never used in production. Matches public/samples/bill.svg. */
import type { Message } from "./agent";

export const JOB_ID = "mock-job";

const at = (confidence: number, ...bbox_norm: number[]) => ({ confidence, sources: [{ page_num: 1, bbox_norm }] });
export const EXTRACT = {
  result: {
    document_type: "bill",
    subject: "Electricity bill",
    sender: "Marudham Electricity Supply",
    recipient_name: "Meena Raghavan",
    amount_due: 1840,
    due_date: "2027-01-03",
    reference_number: "MES-0042-7715",
    requested_action: "Pay the electricity bill by the due date",
  },
  annotations: {
    document_type: at(0.97, 0.08, 0.15, 0.4, 0.18),
    subject: at(0.96, 0.08, 0.15, 0.4, 0.18),
    sender: at(0.98, 0.08, 0.06, 0.72, 0.1),
    recipient_name: at(0.96, 0.08, 0.235, 0.4, 0.265),
    amount_due: at(0.97, 0.58, 0.64, 0.93, 0.7),
    due_date: at(0.62, 0.58, 0.725, 0.93, 0.765),
    reference_number: at(0.95, 0.58, 0.235, 0.93, 0.265),
    requested_action: at(0.9, 0.08, 0.83, 0.9, 0.86),
  },
};

export const TRANSLATION: Record<string, string> = {
  "ta-IN": "இது 1840 ரூபாய் மின் கட்டண பில். 3 ஜனவரி 2027 க்குள் செலுத்த வேண்டும். நினைவூட்டல் தயார்.",
  "hi-IN": "यह 1840 रुपये का बिजली का बिल है। 3 जनवरी 2027 तक भुगतान करना है। रिमाइंडर तैयार है।",
};

export function chat(messages: Message[]): Message {
  const use = (name: string, args: object): Message => ({
    role: "assistant",
    content: null,
    tool_calls: [{ id: "mock", type: "function", function: { name, arguments: JSON.stringify(args) } }],
  });
  const usedTool = messages.some((m) => m.role === "tool");
  if (messages[1].content?.includes("2027-01-03")) {
    return usedTool
      ? { role: "assistant", content: "This is an electricity bill for ₹1840. Pay it by 3 January 2027. I prepared a reminder for you." }
      : use("create_reminder", { title: "Pay electricity bill", date: "2027-01-03", notes: "Pay ₹1840 to Marudham Electricity Supply" });
  }
  return usedTool
    ? { role: "assistant", content: "I drafted your letter. Fill in the blanks before you send it." }
    : use("write_application", { subject: "Request for leave", body: "Dear [manager's name],\n\nI request leave on [dates] because [reason].\n\nThank you,\n[your name]" });
}

/** A tenth of a second of silent WAV audio. */
export function silence(): string {
  const samples = 800;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  return wav.toString("base64");
}
