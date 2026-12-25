"use client";
import { useState } from "react";
import { CHOICES, CRITICAL, dateInWords, FIELD_KEYS, inRupees, isValidValue, MONEY, type Fact, type FieldKey, type Facts } from "@/lib/facts";

const LABELS: Record<FieldKey, string> = {
  document_type: "Type",
  subject: "About",
  sender: "From",
  recipient_name: "Addressed to",
  total_amount: "Total",
  amount_paid: "Already paid",
  payment_status: "Payment",
  amount_due: "Still to pay",
  due_date: "Due date",
  reference_number: "Reference number",
  requested_action: "What it asks",
};
const PAYMENT: FieldKey[] = ["payment_status", "total_amount", "amount_paid"];
const ORDER: FieldKey[] = [...PAYMENT, ...CRITICAL, ...FIELD_KEYS.filter((k) => !CRITICAL.includes(k) && !PAYMENT.includes(k))];
const inWords = (choice: string) => choice[0].toUpperCase() + choice.slice(1).replace("_", " ");

function show(key: FieldKey, value: string): string {
  if (!isValidValue(key, value)) return value;
  if (MONEY.includes(key)) return inRupees(value);
  if (key === "due_date") return dateInWords(value);
  if (CHOICES[key]) return inWords(value);
  return value;
}

export function FactList(props: {
  facts: Facts;
  selected: FieldKey | null;
  onSelect: (key: FieldKey) => void;
  onShow: (key: FieldKey) => void;
  onChange: (key: FieldKey, fact: Fact) => void;
}) {
  const [editing, setEditing] = useState<FieldKey | null>(null);
  return (
    <ul className="facts">
      {ORDER.filter((key) => !PAYMENT.includes(key) || props.facts[key].value).map((key) => {
        const fact = props.facts[key];
        const asking = editing === key || fact.status === "check";
        return (
          <li key={key} className={props.selected === key ? "fact selected" : "fact"}>
            <span className="label">{LABELS[key]}</span>
            {asking ? (
              <Editor
                key={fact.value}
                name={key}
                fact={fact}
                onFocus={() => props.onSelect(key)}
                onDone={(next) => { props.onChange(key, next); setEditing(null); }}
              />
            ) : (
              <>
                <span className={fact.value ? "value" : "value none"}>{fact.value ? show(key, fact.value) : "Not on the page"}</span>
                <span className="row">
                  {fact.box && fact.value && (
                    <button className="link" aria-pressed={props.selected === key} aria-label={`Show ${LABELS[key]} on the page`} onClick={() => props.onShow(key)}>
                      Show on page
                    </button>
                  )}
                  <button className="link" aria-label={`${fact.value ? "Change" : "Add"} ${LABELS[key]}`} onClick={() => setEditing(key)}>
                    {fact.value ? "Change" : "Add"}
                  </button>
                </span>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Editor({ name, fact, onDone, onFocus }: { name: FieldKey; fact: Fact; onDone: (fact: Fact) => void; onFocus: () => void }) {
  const usable = fact.value !== null && ((name !== "due_date" && !CHOICES[name]) || isValidValue(name, fact.value));
  const [value, setValue] = useState(usable ? fact.value! : (CHOICES[name]?.[0] ?? ""));
  const [error, setError] = useState("");
  return (
    <form
      className="editor"
      onSubmit={(event) => {
        event.preventDefault();
        const clean = MONEY.includes(name) ? value.replace(/[₹,\s]/g, "") : value.trim();
        if (!isValidValue(name, clean)) setError(MONEY.includes(name) ? "Enter an amount, such as 1840." : "Enter a value.");
        else onDone({ ...fact, value: clean, status: "confirmed" });
      }}
    >
      {fact.status === "check" && <p className="warn">Please check this against the page.</p>}
      {CHOICES[name] ? (
        <select aria-label={LABELS[name]} value={value} onFocus={onFocus} onChange={(event) => setValue(event.target.value)}>
          {CHOICES[name].map((choice) => <option key={choice} value={choice}>{inWords(choice)}</option>)}
        </select>
      ) : (
      <input
        aria-label={LABELS[name]}
        aria-invalid={Boolean(error)}
        type={name === "due_date" ? "date" : "text"}
        inputMode={MONEY.includes(name) ? "decimal" : undefined}
        value={value}
        onFocus={onFocus}
        onChange={(event) => { setValue(event.target.value); setError(""); }}
      />
      )}
      <div className="row">
        <button className="button small primary">This is right</button>
        <button type="button" className="link" onClick={() => onDone({ value: null, confidence: 0, status: "missing", box: null })}>
          Not on the page
        </button>
      </div>
      {error && <p role="alert" className="warn">{error}</p>}
    </form>
  );
}
