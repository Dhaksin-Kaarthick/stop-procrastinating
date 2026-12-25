"use client";
import { useState } from "react";
import type { Action } from "@/lib/agent";
import { buildIcs } from "@/lib/ics";
import { download } from "./browser";

export const showDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export function ActionCard({ action }: { action: Action }) {
  if (action.type === "question") {
    return (
      <article className="card ask">
        <h3>One thing I need from you</h3>
        <p>{action.question}</p>
        <p className="hint">Add the answer to your request above, then prepare again.</p>
      </article>
    );
  }
  if (action.type === "reminder") {
    return (
      <article className="card">
        <h3>{action.title}</h3>
        <p>
          <strong>{showDate(action.date)}</strong>, with an alert at 9 am the day before.
        </p>
        <p>{action.notes}</p>
        <button
          className="button primary"
          onClick={() => download("reminder.ics", buildIcs(action, `${crypto.randomUUID()}@stop-procrastinating`, new Date()), "text/calendar")}
        >
          Add to calendar
        </button>
      </article>
    );
  }
  return <Draft action={action} />;
}

function Draft({ action }: { action: Extract<Action, { subject: string }> }) {
  const [body, setBody] = useState(action.body);
  const [copied, setCopied] = useState("");
  const blanks = body.match(/\[[^\]]+\]/g)?.length ?? 0;
  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopied("Copied");
    } catch {
      setCopied("Couldn't copy. Select the text instead.");
    }
  }
  return (
    <article className="card">
      <h3>{action.subject}</h3>
      <label className="field">
        <span>{action.type === "reply" ? "Your reply" : "Your letter"}, ready to edit</span>
        <textarea rows={11} value={body} onChange={(e) => { setBody(e.target.value); setCopied(""); }} />
      </label>
      {blanks > 0 && <p className="hint">{blanks === 1 ? "1 blank" : `${blanks} blanks`} in [brackets] to fill in before you send it.</p>}
      <div className="row">
        <button className="button primary" onClick={copy}>Copy</button>
        <a className="button" href={`mailto:?subject=${encodeURIComponent(action.subject)}&body=${encodeURIComponent(body)}`}>Open in email</a>
        <span role="status">{copied}</span>
      </div>
    </article>
  );
}
