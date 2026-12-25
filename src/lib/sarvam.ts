import "server-only";
import { randomUUID } from "node:crypto";
import type { Chat, Message } from "./agent";
import { audioUpload } from "./audio";
import { EXTRACT_INSTRUCTIONS, EXTRACT_SCHEMA, toFacts, type Facts } from "./facts";
import * as mock from "./mock";
import type { Language } from "./translate";

const BASE = "https://api.sarvam.ai";
export const isMock = process.env.SARVAM_MOCK === "1" && process.env.NODE_ENV !== "production";

/** An error whose message is safe to show to the user. */
export class SarvamError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function friendly(status: number): SarvamError {
  if (status === 401 || status === 403) return new SarvamError("The Sarvam API key is missing or not accepted.", 503);
  if (status === 402) return new SarvamError("The Sarvam credits have run out, so live reading is off for now.", 503);
  if (status === 429) return new SarvamError("Too many requests right now. Wait a minute and try again.", 429);
  return new SarvamError("Sarvam couldn't process this. Please try again.", 502);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function call<T>(path: string, init: RequestInit, timeoutMs = 45_000): Promise<T> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw friendly(401);
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(BASE + path, {
        ...init,
        headers: { ...init.headers, "api-subscription-key": key },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch {
      throw new SarvamError("Sarvam took too long to answer. Please try again.", 504);
    }
    if (response.ok) return (await response.json()) as T;
    if (response.status === 429 && attempt < 2) {
      await wait(1500 * (attempt + 1));
      continue;
    }
    const body = await response.text();
    console.error(`Sarvam ${path.split("?")[0]} returned ${response.status}: ${body.slice(0, 500)}`);
    throw friendly(response.status);
  }
}

const post = <T>(path: string, body: object, timeoutMs?: number) =>
  call<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, timeoutMs);

/** Document AI Extract: starts reading a page and returns the job ID. */
export async function startExtract(file: File, language: string): Promise<string> {
  if (isMock) return mock.JOB_ID;
  const form = new FormData();
  form.set("file", file, file.type === "image/png" ? "page.png" : "page.jpg");
  form.set("schema", JSON.stringify(EXTRACT_SCHEMA));
  form.set("instructions", EXTRACT_INSTRUCTIONS);
  form.set("language", language);
  form.set("mode", "basic");
  // The page must stay as the user sees it, or the proof boxes would point to the wrong place.
  form.set("auto_orient", "false");
  const job = await call<{ job_id: string }>("/doc-ai/v1/job/extract", {
    method: "POST",
    headers: { "Idempotency-Key": randomUUID() },
    body: form,
  });
  return job.job_id;
}

/** Returns Sarvam's own result once the job is done, or null while it is still running. */
export async function getRawExtract(jobId: string): Promise<Parameters<typeof toFacts>[0] | null> {
  if (isMock) return mock.EXTRACT;
  const path = `/doc-ai/v1/job/${encodeURIComponent(jobId)}`;
  const { status } = await call<{ status: string }>(`${path}/status`, {});
  if (status === "failed" || status === "rejected") {
    throw new SarvamError("That page couldn't be read. Try a sharper photo in good light.", 422);
  }
  if (status !== "completed" && status !== "partially_completed") return null;
  return call(`${path}/results`, {});
}

export async function getExtract(jobId: string): Promise<Facts | null> {
  const raw = await getRawExtract(jobId);
  return raw && toFacts(raw);
}

/** Sarvam 105B with tool calling. */
export const chat: Chat = async (messages, tools) => {
  if (isMock) return mock.chat(messages);
  const data = await post<{ choices: { message: Message }[] }>("/v2/chat/completions", {
    model: "sarvam-105b",
    messages,
    tools,
    tool_choice: "auto",
    temperature: 0.2,
    reasoning_effort: "low",
    max_tokens: 4096,
  });
  const message = data.choices?.[0]?.message;
  if (!message) throw friendly(502);
  return message;
};

/** Sarvam Translate, for explanations. It keeps the text in one language, where Mayura's colloquial modes mix in English. */
export async function translate(text: string, language: Language): Promise<string> {
  if (isMock) return mock.TRANSLATION[language] ?? text;
  const data = await post<{ translated_text: string }>("/translate", {
    input: text,
    source_language_code: "en-IN",
    target_language_code: language,
    model: "sarvam-translate:v1",
    numerals_format: "international",
  });
  return data.translated_text;
}

/** Mayura, for requests: it can detect the language itself. */
export async function toEnglish(text: string): Promise<string> {
  if (isMock) return text;
  const data = await post<{ translated_text: string }>("/translate", {
    input: text,
    source_language_code: "auto",
    target_language_code: "en-IN",
    model: "mayura:v1",
    numerals_format: "international",
  });
  return data.translated_text;
}

const VOICES: Record<Language, string> = {
  "en-IN": "ishita_en_customer",
  "ta-IN": "nila_ta_customer",
  "hi-IN": "ritu_hi_customer_warm",
};

/** Bulbul text to speech. Returns base64 WAV audio. */
export async function speak(text: string, language: Language): Promise<string> {
  if (isMock) return mock.silence();
  const data = await post<{ audios: string[] }>("/text-to-speech", {
    text,
    language_code: language,
    speaker: VOICES[language],
    model: "bulbul:v4-flash",
    enable_preprocessing: true,
  });
  if (!data.audios?.[0]) throw friendly(502);
  return data.audios[0];
}

/** Saaras speech to text, for clips of up to 30 seconds. */
export async function listen(audio: File): Promise<string> {
  if (isMock) return "Write a leave letter to my manager";
  const form = new FormData();
  const { type, name } = audioUpload(audio.type);
  form.set("file", new Blob([audio], { type }), name);
  form.set("model", "saaras:v4");
  form.set("mode", "transcribe");
  form.set("language_code", "unknown");
  const data = await call<{ transcript: string }>("/speech-to-text", { method: "POST", body: form });
  return data.transcript.trim();
}
