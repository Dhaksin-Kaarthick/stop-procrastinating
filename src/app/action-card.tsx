"use client";
import { useState } from "react";
import type { Action } from "@/lib/agent";
import { dateInWords } from "@/lib/facts";
import { buildIcs } from "@/lib/ics";
import ClickSpark from "@/react-bits/ClickSpark";
import { download } from "./browser";
import { Icon } from "./icons";

/** A small burst when the user finishes something. */
const Done = ({ children }: { children: React.ReactNode }) => (
  <ClickSpark sparkColor={["#012db2", "#ff7bd4"]} sparkRadius={34} sparkCount={10} sparkWidth={3} style={{ width: "fit-content", height: "auto" }}>
    {children}
  </ClickSpark>
);

export function ActionCard({ action }: { action: Action }) {
  if (action.type === "question") {
    return (
      <article className="slip ask">
        <h3>One thing I need from you</h3>
        <p>{action.question}</p>
        <p className="hint">Add the answer to your request above, then prepare again.</p>
      </article>
    );
  }
  if (action.type === "reminder") {
    return (
      <article className="slip">
        <h3>{action.title}</h3>
        <p className="when">{dateInWords(action.date)}</p>
        <p>You’ll get an alert at 9 am the day before.</p>
        <p>{action.notes}</p>
        <Done><button
          className="button primary"
          onClick={() => download("reminder.ics", buildIcs(action, `${crypto.randomUUID()}@stop-procrastinating`, new Date()), "text/calendar")}
        >
          <Icon name="calendar" />Add to calendar
        </button></Done>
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
    <article className="slip">
      <h3>{action.subject}</h3>
      <label className="field">
        <span>{action.type === "reply" ? "Your reply" : "Your letter"}, ready to edit</span>
        <textarea rows={11} value={body} onChange={(e) => { setBody(e.target.value); setCopied(""); }} />
      </label>
      {blanks > 0 && <p className="hint">{blanks === 1 ? "1 blank" : `${blanks} blanks`} in [brackets] to fill in before you send it.</p>}
      <div className="row">
        <Done><button className="button primary" onClick={copy}><Icon name="copy" />Copy</button></Done>
        <a className="button" href={`mailto:?subject=${encodeURIComponent(action.subject)}&body=${encodeURIComponent(body)}`}><Icon name="mail" />Open in email</a>
        <span role="status">{copied}</span>
      </div>
    </article>
  );
}
