"use client";

import { useEffect, useState } from "react";
import { DictateButton } from "@/components/dictate-button";
import { appendText } from "@/lib/diary";
import { FEEDBACK_KINDS, formatDuration, QUESTIONS, type FeedbackKind } from "@/lib/feedback";

// Zpětná vazba v prohlížeči. Posílá jen text od uživatele a technický kontext (stránka, prohlížeč,
// okno, poslední chyba z konzole) – nikdy obsah deníku. Účet, roli, verzi a dobu zápisu doplní server.

let lastError: string | null = null;

function context() {
  return {
    page: window.location.pathname + window.location.search,
    browser: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    ...(lastError ? { lastError } : {}),
  };
}

type Payload = {
  kind: FeedbackKind;
  text?: string;
  who?: string;
  questionId?: string;
  question?: string;
  thumbsUp?: boolean;
  recordId?: string;
};

const SEND_ERROR = "Odeslání se nepovedlo, zkuste to prosím znovu.";

async function sendFeedback(payload: Payload): Promise<string | null> {
  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, context: context() }),
    });
    return res.ok ? null : ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? SEND_ERROR;
  } catch {
    return SEND_ERROR;
  }
}

/** Zachytávání poslední chyby z konzole a uložení `?od=jmeno` do cookie. */
function useFeedbackSetup() {
  useEffect(() => {
    const od = new URLSearchParams(window.location.search).get("od");
    if (od) document.cookie = `od=${encodeURIComponent(od.slice(0, 100))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    const remember = (message: unknown) => {
      lastError = String(message instanceof Error ? message.message : message).slice(0, 500);
    };
    const onError = (e: ErrorEvent) => remember(e.message);
    const onRejection = (e: PromiseRejectionEvent) => remember(e.reason);
    const original = console.error;
    console.error = (...args: unknown[]) => {
      remember(args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
      original(...args);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      console.error = original;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

/** Tlačítko „Zpětná vazba“ v hlavičce každé stránky (i pro nepřihlášené); otevře malý panel. */
export function FeedbackButton() {
  useFeedbackSetup();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("chyba");
  const [text, setText] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const failed = await sendFeedback({ kind, text, who });
    setError(failed ?? "");
    setState(failed ? "error" : "sent");
    if (!failed) setText("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setState("idle");
        }}
        className="text-sm text-slate-300 underline hover:text-white"
      >
        Zpětná vazba
      </button>
      {open && (
        <div className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md p-3 text-slate-900 sm:right-4 sm:bottom-4 sm:left-auto">
          <div className="card space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Zpětná vazba</h2>
              <button type="button" onClick={() => setOpen(false)} className="btn min-h-10 px-3" aria-label="Zavřít">
                ✕
              </button>
            </div>
            {state === "sent" ? (
              <p className="font-medium text-green-700">Děkujeme, zpráva odešla.</p>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {(["chyba", "napad", "dojem"] as const).map((k) => (
                    <label key={k} className="chip">
                      <input type="radio" name="feedback-kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                      {FEEDBACK_KINDS[k]}
                    </label>
                  ))}
                </div>
                <div className="flex items-start gap-2">
                  <textarea
                    className="input min-h-24"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Co nefunguje, co chybí, jak na vás appka působí…"
                    required
                  />
                  <DictateButton onText={(t) => setText((prev) => appendText(prev, t))} />
                </div>
                <input className="input" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Kdo jste (nepovinné)" />
                <p className="text-xs text-slate-500">
                  Přiložíme adresu stránky, prohlížeč a případnou chybu. Obsah deníku nikdy.
                </p>
                {state === "error" && <p className="text-sm text-red-700">{error}</p>}
                <button className="btn-primary w-full" disabled={state === "sending" || !text.trim()}>
                  {state === "sending" ? "Odesílám…" : "Odeslat"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// Otázky ve správnou chvíli: nejvýš jedna za návštěvu (sessionStorage), jdou zavřít.
const ASKED_THIS_VISIT = "feedback:zeptano";

/** Karta s otázkou: palec nahoru / dolů a nepovinná věta, odešle se jedním tlačítkem. */
function QuestionCard({
  id,
  question,
  recordId,
  intro,
  onClose,
}: {
  id: string;
  question: string;
  recordId?: string;
  intro?: string;
  onClose: () => void;
}) {
  const [thumbsUp, setThumbsUp] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const failed = await sendFeedback({ kind: "otazka", questionId: id, question, thumbsUp: thumbsUp ?? undefined, text, recordId });
    setError(failed ?? "");
    setState(failed ? "error" : "sent");
  }

  return (
    <section className="card space-y-3 border-amber-400 bg-amber-50">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-slate-500 uppercase">Krátká otázka</p>
          {intro && <p className="mt-1">{intro}</p>}
          <p className="font-semibold">{question}</p>
        </div>
        <button type="button" onClick={onClose} className="btn min-h-10 shrink-0 px-3" aria-label="Zavřít">
          ✕
        </button>
      </div>
      {state === "sent" ? (
        <p className="font-medium text-green-700">Děkujeme.</p>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <div className="flex gap-2">
            {[true, false].map((value) => (
              <button
                key={String(value)}
                type="button"
                onClick={() => setThumbsUp(value)}
                aria-pressed={thumbsUp === value}
                aria-label={value ? "Palec nahoru" : "Palec dolů"}
                className={`btn text-xl ${thumbsUp === value ? "border-amber-500 bg-amber-100" : ""}`}
              >
                {value ? "👍" : "👎"}
              </button>
            ))}
          </div>
          <div className="flex items-start gap-2">
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Jedna věta (nepovinné)"
            />
            <DictateButton onText={(t) => setText((prev) => appendText(prev, t))} />
          </div>
          {state === "error" && <p className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={state === "sending" || (thumbsUp === null && !text.trim())}>
            {state === "sending" ? "Odesílám…" : "Odeslat"}
          </button>
        </form>
      )}
    </section>
  );
}

/**
 * Otázka po uzavření dne – jen u prvních tří uzavřených dnů v tomto prohlížeči (demo účet je sdílený)
 * a nejvýš jednou za návštěvu. Ukáže i změřenou dobu zápisu.
 */
export function CloseDayQuestion({ recordId, entrySeconds }: { recordId: string; entrySeconds: number | null }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const countKey = `feedback:${QUESTIONS.closeDay.id}:pocet`;
    const count = Number(localStorage.getItem(countKey) ?? 0);
    if (count >= 3 || sessionStorage.getItem(ASKED_THIS_VISIT)) return;
    localStorage.setItem(countKey, String(count + 1));
    sessionStorage.setItem(ASKED_THIS_VISIT, QUESTIONS.closeDay.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- úložiště je jen v prohlížeči
    setVisible(true);
  }, []);
  if (!visible) return null;

  return (
    <QuestionCard
      id={QUESTIONS.closeDay.id}
      question={QUESTIONS.closeDay.text}
      recordId={recordId}
      intro={entrySeconds != null ? `Zápis podle appky trval ${formatDuration(entrySeconds)} (cíl jsou 2 minuty).` : undefined}
      onClose={() => setVisible(false)}
    />
  );
}

/** Formulář exportu PDF; po prvním exportu v tomto prohlížeči se jednou zeptá, jestli by deník obstál při kontrole. */
export function ExportForm({ action, from, to }: { action: string; from: string; to: string }) {
  const [asking, setAsking] = useState(false);

  function onSubmit() {
    const key = `feedback:${QUESTIONS.pdfExport.id}`;
    if (localStorage.getItem(key) || sessionStorage.getItem(ASKED_THIS_VISIT)) return;
    localStorage.setItem(key, "zeptano");
    sessionStorage.setItem(ASKED_THIS_VISIT, QUESTIONS.pdfExport.id);
    setTimeout(() => setAsking(true), 1500); // ať se nejdřív rozjede stahování
  }

  return (
    <>
      <form action={action} method="get" onSubmit={onSubmit} className="grid grid-cols-2 gap-3">
        <label>
          <span className="label">Od</span>
          <input type="date" name="od" defaultValue={from} className="input" />
        </label>
        <label>
          <span className="label">Do</span>
          <input type="date" name="do" defaultValue={to} className="input" />
        </label>
        <button className="btn-dark col-span-2">📄 Stáhnout PDF deníku</button>
      </form>
      {asking && <QuestionCard id={QUESTIONS.pdfExport.id} question={QUESTIONS.pdfExport.text} onClose={() => setAsking(false)} />}
    </>
  );
}
