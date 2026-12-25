"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "./browser";
import { Icon } from "./icons";

const BARS = [2, 4, 7, 11, 16];

/** Records up to 28 seconds (Saaras accepts 30) and returns the words. */
export function VoiceButton({ onText, onError }: { onText: (text: string) => void; onError: (message: string) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const bars = useRef<HTMLSpanElement>(null);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  /** Moves the bars with the person's voice, so they can see that they are being heard. */
  function showLevel(stream: MediaStream): () => void {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 64;
    context.createMediaStreamSource(stream).connect(analyser);
    const levels = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;
    const draw = () => {
      analyser.getByteFrequencyData(levels);
      Array.from(bars.current?.children ?? []).forEach((bar, i) => {
        (bar as HTMLElement).style.transform = `scaleY(${Math.max(0.15, levels[BARS[i]] / 255)})`;
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      void context.close();
    };
  }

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
    const hideLevel = showLevel(stream);
    current.ondataavailable = (event) => chunks.push(event.data);
    current.onstop = async () => {
      clearTimeout(timer);
      hideLevel();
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
      {state === "recording" ? <span ref={bars} className="bars" aria-hidden="true">{BARS.map((bar) => <i key={bar} />)}</span> : <Icon name="mic" />}
      {state === "idle" ? "Speak" : state === "recording" ? "Stop recording" : "Writing it down…"}
    </button>
  );
}
