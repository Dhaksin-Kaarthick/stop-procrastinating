"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "./browser";

/** Records up to 28 seconds (Saaras accepts 30) and returns the words. */
export function VoiceButton({ onText, onError }: { onText: (text: string) => void; onError: (message: string) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError("I can't use the microphone. Allow it in your browser, or type instead.");
      return;
    }
    const current = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    const timer = setTimeout(() => current.state === "recording" && current.stop(), 28_000);
    current.ondataavailable = (event) => chunks.push(event.data);
    current.onstop = async () => {
      clearTimeout(timer);
      stream.getTracks().forEach((track) => track.stop());
      setState("working");
      const form = new FormData();
      form.set("audio", new Blob(chunks, { type: current.mimeType }), "speech");
      try {
        onText((await api<{ text: string }>("/api/listen", { method: "POST", body: form })).text);
      } catch (error) {
        onError((error as Error).message);
      }
      setState("idle");
    };
    recorder.current = current;
    current.start();
    setState("recording");
  }

  return (
    <button
      type="button"
      className={state === "recording" ? "button recording" : "button"}
      disabled={state === "working"}
      onClick={() => (state === "recording" ? recorder.current?.stop() : start())}
    >
      {state === "idle" ? "Speak" : state === "recording" ? "Stop recording" : "Writing it down…"}
    </button>
  );
}
