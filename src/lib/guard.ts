import { FIELD_KEYS, isRealDate, usable, type Facts } from "./facts";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY_MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b`, "gi");
const MONTH_DAY = new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\d)`, "gi");

/** Every number in the text, in a comparable form: "1,250.00" and "1250" match, and so do "03" and "3". */
export function numbersIn(text: string): string[] {
  const matches = text.normalize("NFKC").match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
  return matches.map((n) => {
    const plain = n.replace(/,/g, "");
    const trimmed = plain.includes(".") ? plain.replace(/0+$/, "").replace(/\.$/, "") : plain;
    return trimmed.replace(/^0+(?=\d)/, "");
  });
}

/** Dates written with a month name, as "day-month", such as "3-jan". */
function namedDatesIn(text: string): string[] {
  const dates: string[] = [];
  for (const m of text.matchAll(DAY_MONTH)) dates.push(`${Number(m[1])}-${m[2].slice(0, 3).toLowerCase()}`);
  for (const m of text.matchAll(MONTH_DAY)) dates.push(`${Number(m[2])}-${m[1].slice(0, 3).toLowerCase()}`);
  return dates;
}

/** Numbers and dates in the text that don't come from a checked fact, the user's request or today's date. */
export function findUnsupported(text: string, facts: Facts, request: string, today: string): string[] {
  const sources = [request, today];
  const dates = [today];
  for (const key of FIELD_KEYS) {
    const value = usable(facts, key);
    if (value) sources.push(value);
  }
  const due = usable(facts, "due_date");
  if (due) dates.push(due);

  const allowedNumbers = new Set(sources.flatMap(numbersIn));
  const allowedDates = new Set([
    ...sources.flatMap(namedDatesIn),
    ...dates.map((d) => `${Number(d.slice(8, 10))}-${MONTHS[Number(d.slice(5, 7)) - 1]}`),
  ]);
  return [
    ...new Set([
      ...numbersIn(text).filter((n) => !allowedNumbers.has(n)),
      ...namedDatesIn(text).filter((d) => !allowedDates.has(d)),
    ]),
  ];
}

/** Returns why a reminder can't be made, or null if it can. */
export function checkReminder(date: string, facts: Facts, today: string): string | null {
  if (usable(facts, "payment_status") === "paid") return "This bill is already paid, so it needs no reminder.";
  if (!isRealDate(date)) return "The date must be a real date written as YYYY-MM-DD.";
  if (date !== usable(facts, "due_date")) return "The date must be the checked due date from the document.";
  if (date < today) return "The due date has already passed. Tell the user it is overdue instead.";
  return null;
}
