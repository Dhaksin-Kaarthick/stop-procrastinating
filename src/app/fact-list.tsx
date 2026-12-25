"use client";
import { useState } from "react";
import { CRITICAL, FIELD_KEYS, isValidValue, type Fact, type FieldKey, type Facts } from "@/lib/facts";
import { showDate } from "./action-card";

const LABELS: Record<FieldKey, string> = {
  document_type: "Type",
  sender: "From",
  recipient_name: "Addressed to",
  amount_due: "Amount to pay",
  due_date: "Due date",
  reference_number: "Reference number",
  requested_action: "What it asks",
};
const ORDER: FieldKey[] = ["amount_due", "due_date", "reference_number", ...FIELD_KEYS.filter((k) => !CRITICAL.includes(k))];

function show(key: FieldKey, value: string): string {
  if (!isValidValue(key, value)) return value;
  if (key === "amount_due") return `₹${Number(value).toLocaleString("en-IN")}`;
  if (key === "due_date") return showDate(value);
  if (key === "document_type") return value[0].toUpperCase() + value.slice(1);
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
      {ORDER.map((key) => {
        const fact = props.facts[key];
        const asking = editing === key || (fact.status === "check" && CRITICAL.includes(key));
        return (
          <li key={key} className={props.selected === key ? "fact selected" : "fact"}>
            <span className="label">{LABELS[key]}</span>
            {asking ? (
              <Editor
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
  const usable = fact.value !== null && (name !== "due_date" || isValidValue(name, fact.value));
  const [value, setValue] = useState(usable ? fact.value! : "");
  const [error, setError] = useState("");
  return (
    <form
      className="editor"
      onSubmit={(event) => {
        event.preventDefault();
        const clean = name === "amount_due" ? value.replace(/[₹,\s]/g, "") : value.trim();
        if (!isValidValue(name, clean)) setError(name === "amount_due" ? "Enter an amount, such as 1840." : "Enter a value.");
        else onDone({ ...fact, value: clean, status: "confirmed" });
      }}
    >
      {fact.status === "check" && <p className="warn">Please check this against the page.</p>}
      <input
        aria-label={LABELS[name]}
        aria-invalid={Boolean(error)}
        type={name === "due_date" ? "date" : "text"}
        inputMode={name === "amount_due" ? "decimal" : undefined}
        value={value}
        onFocus={onFocus}
        onChange={(event) => { setValue(event.target.value); setError(""); }}
      />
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
