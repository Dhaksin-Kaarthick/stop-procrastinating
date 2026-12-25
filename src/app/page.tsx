"use client";
import { useEffect, useRef, useState } from "react";
import type { Action } from "@/lib/agent";
import { emptyFacts, FIELD_KEYS, type FieldKey, type Facts } from "@/lib/facts";
import { LANGUAGES, type Language, type Translated } from "@/lib/translate";
import { ActionCard } from "./action-card";
import { api, sendJson, toPage } from "./browser";
import { FactList } from "./fact-list";
import { VoiceButton } from "./voice-button";

interface Page { url: string; blob: Blob }
interface Outcome { explanation: Translated; actions: Action[]; id: number }

const PAGE_LANGUAGES = { "en-IN": "English", "ta-IN": "Tamil", "hi-IN": "Hindi", indic: "Other or mixed" };

export default function Home() {
  const [language, setLanguage] = useState<Language>("en-IN");
  const [pageLanguage, setPageLanguage] = useState("en-IN");
  const [page, setPage] = useState<Page | null>(null);
  const [facts, setFacts] = useState<Facts | null>(null);
  const [selected, setSelected] = useState<FieldKey | null>(null);
  const [wish, setWish] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [mock, setMock] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);

  useEffect(() => () => { if (page) URL.revokeObjectURL(page.url); }, [page]);
  useEffect(() => { if (outcome) results.current?.focus(); }, [outcome]);

  /** Shows progress, and turns a failure into a message. */
  async function run(label: string, work: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy("");
    }
  }

  function clearOutcome() {
    player.current?.pause();
    setOutcome(null);
  }

  const open = (source: string, turns = 0) =>
    run("Opening the page…", async () => {
      const blob = await toPage(source, turns);
      setPage({ blob, url: URL.createObjectURL(blob) });
      setFacts(null);
      setSelected(null);
      clearOutcome();
    });

  async function openFile(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    await open(url);
    URL.revokeObjectURL(url);
  }

  const read = () =>
    run("Reading the page. This can take up to a minute…", async () => {
      const form = new FormData();
      form.set("file", page!.blob, "page.jpg");
      form.set("language", pageLanguage);
      const { jobId } = await api<{ jobId: string }>("/api/documents", { method: "POST", body: form });
      for (let tries = 0; tries < 30; tries++) {
        const status = await api<{ facts: Facts | null; mock: boolean }>(`/api/documents/${jobId}`);
        if (status.facts) {
          setFacts(status.facts);
          setMock(status.mock);
          setSelected(FIELD_KEYS.find((key) => status.facts![key].status === "check") ?? "amount_due");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
      throw new Error("Reading is taking too long. Please try again.");
    });

  const prepare = () =>
    run("Preparing everything…", async () => {
      clearOutcome();
      const result = await sendJson<Omit<Outcome, "id"> & { mock: boolean }>("/api/agent", { facts: facts ?? emptyFacts(), request: wish, language });
      setMock(result.mock);
      setOutcome({ ...result, id: Date.now() });
    });

  const play = () =>
    run("Getting the voice ready…", async () => {
      const { audio } = await sendJson<{ audio: string }>("/api/speak", outcome!.explanation);
      player.current?.pause();
      player.current = new Audio(`data:audio/wav;base64,${audio}`);
      await player.current.play();
    });

  /** Highlights a value, and brings the page back into view on a phone. */
  function show(key: FieldKey) {
    setSelected(key);
    requestAnimationFrame(() => document.querySelector(".marker")?.scrollIntoView({ block: "center" }));
  }

  const toCheck = facts ? FIELD_KEYS.filter((key) => facts[key].status === "check").length : 0;
  const box = facts && selected ? facts[selected].box : null;
  const canPrepare = !busy && !toCheck && (page ? Boolean(facts) : Boolean(wish.trim()));

  return (
    <div className="shell">
      <header>
        <strong className="name">Stop Procrastinating</strong>
        <label className="language">
          <span>Explain in</span>
          <select value={language} onChange={(event) => { setLanguage(event.target.value as Language); clearOutcome(); }}>
            {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </header>
      {mock && <p className="banner">Test mode: these results are made up, not from Sarvam.</p>}

      <main>
        {!page && (
          <section className="intro">
            <h1>That letter you’ve been avoiding? Let’s finish it.</h1>
            <p>Take a photo of a bill or notice. You’ll hear what it says, see where each detail came from, and get the reminder or reply ready.</p>
          </section>
        )}

        <input ref={picker} type="file" accept="image/jpeg,image/png" hidden onChange={(event) => { openFile(event.target.files?.[0]); event.target.value = ""; }} />

        <div className={page ? "work" : "start"}>
          <section className="paper-side" aria-label="Your document">
            {page ? (
              <>
                <div className="paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={page.url} alt="The page you added" />
                  {box && (
                    <span
                      className="marker"
                      style={{ left: `${box[0] * 100}%`, top: `${box[1] * 100}%`, width: `${(box[2] - box[0]) * 100}%`, height: `${(box[3] - box[1]) * 100}%` }}
                    />
                  )}
                </div>
                <div className="row">
                  <button className="button small" disabled={Boolean(busy)} onClick={() => picker.current?.click()}>Use another photo</button>
                  <button className="button small" disabled={Boolean(busy)} onClick={() => open(page.url, 1)}>Rotate</button>
                </div>
              </>
            ) : (
              <div className="drop">
                <button className="button primary big" disabled={Boolean(busy)} onClick={() => picker.current?.click()}>Add a photo</button>
                <p>
                  No paper nearby? Try a sample:{" "}
                  <button className="link" disabled={Boolean(busy)} onClick={() => open("/samples/bill.svg")}>electricity bill</button> or{" "}
                  <button className="link" disabled={Boolean(busy)} onClick={() => open("/samples/notice.svg")}>college notice</button>
                </p>
              </div>
            )}
          </section>

          <section className="panel" aria-label="Details and help">
            {page && !facts && (
              <div className="card">
                <label className="field">
                  <span>Language on the page</span>
                  <select value={pageLanguage} onChange={(event) => setPageLanguage(event.target.value)}>
                    {Object.entries(PAGE_LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                  </select>
                </label>
                <button className="button primary" disabled={Boolean(busy)} onClick={read}>Read this page</button>
                <p className="hint">The page is sent to Sarvam AI to be read. This app doesn’t keep a copy.</p>
              </div>
            )}
            {facts && (
              <div>
                <h2>What it says</h2>
                <FactList
                  facts={facts}
                  selected={selected}
                  onSelect={setSelected}
                  onShow={show}
                  onChange={(key, fact) => { setFacts({ ...facts, [key]: fact }); clearOutcome(); }}
                />
              </div>
            )}
            {(facts || !page) && (
              <div>
                <label className="field">
                  <span>{page ? "Anything else you need? (optional)" : "Or say what you need written"}</span>
                  <textarea rows={3} maxLength={1000} value={wish} placeholder="Such as: a leave letter to my manager for 28 December" onChange={(event) => setWish(event.target.value)} />
                </label>
                <div className="row">
                  <button className="button primary" disabled={!canPrepare} onClick={prepare}>Prepare it for me</button>
                  <VoiceButton onError={setError} onText={(text) => setWish((old) => (old ? `${old} ${text}` : text))} />
                </div>
                {toCheck > 0 && <p className="hint">Check the {toCheck === 1 ? "marked detail" : `${toCheck} marked details`} first.</p>}
              </div>
            )}

            <p role="status" className="status">{busy}</p>
            {error && <p role="alert" className="error">{error}</p>}

            {outcome && (
              <section ref={results} tabIndex={-1} className="results" aria-label="Prepared for you">
                <p className="explanation" lang={outcome.explanation.language}>{outcome.explanation.text}</p>
                {outcome.explanation.language !== language && <p className="hint">Shown in English because the translation didn’t pass our number check.</p>}
                <button className="button" disabled={Boolean(busy)} onClick={play}>Listen</button>
                {outcome.actions.length > 0 && <h2>Ready for you</h2>}
                {outcome.actions.map((action) => <ActionCard key={`${outcome.id}-${action.type}`} action={action} />)}
                <p className="hint">Nothing is sent or paid until you do it yourself.</p>
              </section>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
