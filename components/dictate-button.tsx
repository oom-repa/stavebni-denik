"use client";

import { useRef, useState, useSyncExternalStore } from "react";

// Diktát přes Web Speech API prohlížeče (cs-CZ) – žádná externí služba.

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
};

function recognitionClass(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const noop = () => () => {};

export function DictateButton({ onText }: { onText: (text: string) => void }) {
  const supported = useSyncExternalStore(noop, () => Boolean(recognitionClass()), () => false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  function toggle() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Recognition = recognitionClass()!;
    const r = new Recognition();
    r.lang = "cs-CZ";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    recognition.current = r;
    r.start();
    setListening(true);
  }

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={listening ? "Zastavit diktát" : "Diktovat"}
      className={`btn shrink-0 ${listening ? "animate-pulse border-red-500 bg-red-50 text-red-700" : ""}`}
    >
      {listening ? "⏹ Stop" : "🎤 Diktovat"}
    </button>
  );
}
