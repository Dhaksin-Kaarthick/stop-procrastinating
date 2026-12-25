"use client";
import { useEffect, useRef, useState } from "react";
import type { Action } from "@/lib/agent";
import { emptyFacts, FIELD_KEYS, type FieldKey, type Facts, withEdit } from "@/lib/facts";
import { LANGUAGES, type Language, type Translated } from "@/lib/translate";
import { ActionCard } from "./action-card";
import { api, sendJson, toPage } from "./browser";
import { FactList } from "./fact-list";
import FoldText from "@/react-bits/FoldText";
import { Icon } from "./icons";
import { PaperFan } from "./paper-fan";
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

  const reading = busy.startsWith("Reading");
  const toCheck = facts ? FIELD_KEYS.filter((key) => facts[key].status === "check").length : 0;
  const box = facts && selected ? facts[selected].box : null;
  const canPrepare = !busy && !toCheck && (page ? Boolean(facts) : Boolean(wish.trim()));

  const request = (
    <div className="request">
      <label className="field">
        <span>{page ? "Anything else you need? (optional)" : "No page to show? Say what you need written"}</span>
        <textarea rows={3} maxLength={1000} value={wish} placeholder="Such as: a leave letter to my manager for 28 December" onChange={(event) => setWish(event.target.value)} />
      </label>
      <div className="row">
        <button className="button primary" disabled={!canPrepare} onClick={prepare}>Prepare it for me</button>
        <VoiceButton onError={setError} onText={(text) => setWish((old) => (old ? `${old} ${text}` : text))} />
      </div>
      {toCheck > 0 && <p className="hint">Check the {toCheck === 1 ? "marked detail" : `${toCheck} marked details`} first.</p>}
    </div>
  );
  const progress = (
    <>
      <p role="status" className="status">{busy}</p>
      {error && <p role="alert" className="error">{error}</p>}
    </>
  );
  const prepared = outcome && (
    <section ref={results} tabIndex={-1} className="results" aria-label="Prepared for you">
      <p className="explanation" lang={outcome.explanation.language}>{outcome.explanation.text}</p>
      {outcome.explanation.language !== language && <p className="hint">Shown in English because the translation didn’t pass our number check.</p>}
      <button className="button" disabled={Boolean(busy)} onClick={play}><Icon name="sound" />Listen</button>
      {outcome.actions.length > 0 && <h2>Ready for you</h2>}
      {outcome.actions.map((action) => <ActionCard key={`${outcome.id}-${action.type}`} action={action} />)}
      <p className="hint">Nothing is sent or paid until you do it yourself.</p>
    </section>
  );

  return (
    <div className={page ? "site working" : "site"}>
      <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { openFile(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="ink">
        <header>
          <a className="name" href="/">Stop Procrastinating</a>
          <label className="language">
            <span>Explain in</span>
            <select value={language} onChange={(event) => { setLanguage(event.target.value as Language); clearOutcome(); }}>
              {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
        </header>
        {!page && (
          <section className="hero">
            <div className="pitch">
              <h1><FoldText text={"That letter you’ve been avoiding?\nLet’s finish it."} splitBy="word" fontSize="inherit" fontWeight="inherit" stagger={0.07} duration={0.7} /></h1>
              <p>Take a photo of a bill or notice. You’ll hear what it says, see where each detail came from, and get the reminder or reply ready.</p>
              <button className="button bright big" disabled={Boolean(busy)} onClick={() => picker.current?.click()}><Icon name="camera" />Add a photo</button>
            </div>
            <div className="pile">
              <PaperFan onPick={(sample) => { if (!busy) { setPageLanguage(sample.language); void open(sample.src); } }} />
              <p>No paper nearby? Tap any of these made-up pages to try it.</p>
            </div>
          </section>
        )}
      </div>
      {mock && <p className="banner">Test mode: these results are made up, not from Sarvam.</p>}

      {page ? (
        <main className="work">
          <section className="paper-side" aria-label="Your document">
            <div className={reading ? "paper reading" : "paper"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.url} alt="The page you added" />
              {box && (
                <span
                  key={selected}
                  className="marker"
                  style={{ left: `${box[0] * 100}%`, top: `${box[1] * 100}%`, width: `${(box[2] - box[0]) * 100}%`, height: `${(box[3] - box[1]) * 100}%` }}
                />
              )}
            </div>
            <div className="row">
              <button className="button small" disabled={Boolean(busy)} onClick={() => picker.current?.click()}><Icon name="camera" />Use another photo</button>
              <button className="button small" disabled={Boolean(busy)} onClick={() => open(page.url, 1)}><Icon name="rotate" />Rotate</button>
            </div>
          </section>
          <section className="panel" aria-label="Details and help">
            {!facts && (
              <div className="start">
                <h2>Is the page clear and upright?</h2>
                <label className="field">
                  <span>Language on the page</span>
                  <select value={pageLanguage} onChange={(event) => setPageLanguage(event.target.value)}>
                    {Object.entries(PAGE_LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                  </select>
                </label>
                <button className="button primary big" disabled={Boolean(busy)} onClick={read}>Read this page</button>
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
                  onChange={(key, fact) => { setFacts(withEdit(facts, key, fact)); clearOutcome(); }}
                />
              </div>
            )}
            {facts && request}
            {progress}
            {prepared}
          </section>
        </main>
      ) : (
        <main>
          <section className="ask-first" aria-label="Ask for a letter">
            {request}
            {progress}
            {prepared}
          </section>
          <section className="proof">
            <div className="crop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/samples/bill.svg" alt="A sample bill with its total, 1,840 rupees, highlighted" />
              <span className="marker" />
            </div>
            <div className="claims">
              <h2>It shows you where it read every number</h2>
              <p>Tap an amount or date and it lights up on your page. If the app can’t point to it, it asks you instead of guessing.</p>
              <p>It explains the page in English, Tamil or Hindi, out loud if you like.</p>
              <p>It never pays or sends anything. You always take the last step.</p>
            </div>
          </section>
          <footer>
            <p>Built with Sarvam AI for the Sarvam Year-End Hackathon. <a href="https://github.com/Dhaksin-Kaarthick/stop-procrastinating#accuracy">See how accurate it is</a></p>
          </footer>
        </main>
      )}
    </div>
  );
}
