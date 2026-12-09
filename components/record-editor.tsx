"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { deleteTemplate, previousDay, saveRecord, saveTemplate } from "@/app/actions";
import { DictateButton } from "@/components/dictate-button";
import {
  appendText,
  formatDate,
  prefill,
  PROFESSIONS,
  WEATHER,
  type RecordData,
  type TemplatePayload,
} from "@/lib/diary";

type Template = { id: string; name: string; payload: TemplatePayload };
type TextField = "worksText" | "materialsText" | "machinesText" | "testsText" | "incidentsText";

const TEXT_FIELDS: { key: TextField; label: string; placeholder: string }[] = [
  { key: "worksText", label: "Provedené práce", placeholder: "Co se dnes udělalo…" },
  { key: "materialsText", label: "Dodávky materiálu", placeholder: "Např. beton C25/30 – 8 m³" },
  { key: "machinesText", label: "Stroje a mechanizace", placeholder: "Např. autojeřáb, bagr" },
  { key: "testsText", label: "Zkoušky a kontroly", placeholder: "Např. tlaková zkouška vody" },
  { key: "incidentsText", label: "Mimořádné události", placeholder: "Úrazy, škody, přerušení prací…" },
];

// Koncept se ukládá do localStorage při každé změně, ať výpadek signálu nezahodí rozepsaný zápis.
const draftKey = (projectId: string, date: string) => `denik:${projectId}:${date}`;
// Začátek zápisu (otevření editoru v této návštěvě) – pro měření doby zápisu do uzavření dne.
const startKey = (projectId: string, date: string) => `denik-start:${projectId}:${date}`;
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

export function RecordEditor({
  projectId,
  date,
  initial,
  templates: initialTemplates,
}: {
  projectId: string;
  date: string;
  initial: RecordData;
  templates: Template[];
}) {
  const router = useRouter();
  const key = draftKey(projectId, date);
  const [data, setData] = useState(initial);
  const [touched, setTouched] = useState(false);
  const [templates, setTemplates] = useState(initialTemplates);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const draft = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const showDraft = !touched && draft !== null && draft !== JSON.stringify(initial);

  useEffect(() => {
    const k = startKey(projectId, date);
    if (!sessionStorage.getItem(k)) sessionStorage.setItem(k, String(Date.now()));
  }, [projectId, date]);

  function update(next: RecordData) {
    setData(next);
    setTouched(true);
    localStorage.setItem(key, JSON.stringify(next));
  }
  const set = <K extends keyof RecordData>(field: K, value: RecordData[K]) => update({ ...data, [field]: value });

  async function copyPrevious() {
    const previous = await previousDay(projectId, date);
    if (!previous) return setMessage("Žádný dřívější zápis ke kopírování.");
    update(prefill(data, previous.data));
    setMessage(`Zkopírováno z ${formatDate(previous.date)}.`);
  }

  function applyTemplate(id: string) {
    const template = templates.find((t) => t.id === id);
    if (!template) return;
    update(prefill(data, template.payload));
    setMessage(`Předvyplněno šablonou „${template.name}“.`);
  }

  async function storeTemplate() {
    const name = window.prompt("Název šablony", "Běžný den");
    if (name === null) return;
    const { workers, worksText, materialsText, machinesText } = data;
    const template = await saveTemplate(name, { workers, worksText, materialsText, machinesText });
    setTemplates([...templates, template]);
    setMessage(`Šablona „${template.name}“ uložena.`);
  }

  async function removeTemplate(id: string) {
    await deleteTemplate(id);
    setTemplates(templates.filter((t) => t.id !== id));
  }

  async function save(close: boolean) {
    if (close && !window.confirm("Uzavřít den? Záznam už nepůjde upravit, jen doplnit dodatkem.")) return;
    setBusy(true);
    try {
      const started = Number(sessionStorage.getItem(startKey(projectId, date)));
      const entrySeconds = close && started ? (Date.now() - started) / 1000 : undefined;
      await saveRecord(projectId, date, data, close, entrySeconds);
      localStorage.removeItem(key);
      setTouched(false);
      setMessage(close ? "Den uzavřen." : "Uloženo ✓");
      if (close) {
        sessionStorage.removeItem(startKey(projectId, date));
        router.replace(`/stavby/${projectId}/den/${date}?uzavreno=1`); // ukáže otázku po uzavření dne
      } else {
        router.refresh();
      }
    } catch {
      setMessage("⚠️ Neuloženo (bez signálu?). Koncept zůstává v telefonu – zkuste to znovu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {showDraft && (
        <div className="card flex flex-wrap items-center gap-2 border-amber-400 bg-amber-50">
          <span className="grow">Máte neuložený koncept tohoto dne.</span>
          <button type="button" className="btn-primary" onClick={() => update(JSON.parse(draft!))}>
            Obnovit koncept
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              localStorage.removeItem(key);
              setTouched(true);
            }}
          >
            Zahodit
          </button>
        </div>
      )}

      <section className="card space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn" onClick={copyPrevious}>
            📋 Zkopírovat včerejšek
          </button>
          <select
            className="input"
            value=""
            onChange={(e) => applyTemplate(e.target.value)}
            aria-label="Předvyplnit šablonou"
          >
            <option value="">🗂️ Šablona…</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        {templates.length > 0 && (
          <details className="text-sm text-slate-600">
            <summary>Spravovat šablony</summary>
            <ul className="mt-2 space-y-1">
              {templates.map((t) => (
                <li key={t.id} className="flex justify-between">
                  {t.name}
                  <button type="button" className="underline" onClick={() => removeTemplate(t.id)}>
                    smazat
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Počasí</h2>
        <div className="flex flex-wrap gap-2">
          {WEATHER.map((w) => (
            <label key={w} className="chip">
              <input
                type="radio"
                name="weather"
                value={w}
                checked={data.weather === w}
                onChange={() => set("weather", w)}
                className="sr-only"
              />
              {w}
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Teplota ráno (°C)</span>
            <input
              name="tempAm"
              inputMode="decimal"
              value={data.tempAm}
              onChange={(e) => set("tempAm", e.target.value)}
              className="input"
            />
          </label>
          <label>
            <span className="label">Odpoledne (°C)</span>
            <input
              name="tempPm"
              inputMode="decimal"
              value={data.tempPm}
              onChange={(e) => set("tempPm", e.target.value)}
              className="input"
            />
          </label>
        </div>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Pracovníci</h2>
        <datalist id="professions">
          {PROFESSIONS.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        {data.workers.map((w, i) => (
          <div key={i} className="flex gap-2">
            <input
              list="professions"
              value={w.profession}
              placeholder="Profese"
              aria-label="Profese"
              onChange={(e) => set("workers", data.workers.map((x, j) => (j === i ? { ...x, profession: e.target.value } : x)))}
              className="input"
            />
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={w.count}
              aria-label="Počet"
              onChange={(e) => set("workers", data.workers.map((x, j) => (j === i ? { ...x, count: Number(e.target.value) } : x)))}
              className="input w-20 shrink-0"
            />
            <button
              type="button"
              className="btn shrink-0"
              aria-label="Odebrat"
              onClick={() => set("workers", data.workers.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn w-full" onClick={() => set("workers", [...data.workers, { profession: "", count: 1 }])}>
          + Přidat profesi
        </button>
      </section>

      {TEXT_FIELDS.map((f) => (
        <section key={f.key} className="card space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">{f.label}</h2>
            <DictateButton onText={(text) => setData((d) => {
              const next = { ...d, [f.key]: appendText(d[f.key], text) };
              localStorage.setItem(key, JSON.stringify(next));
              setTouched(true);
              return next;
            })} />
          </div>
          <textarea
            name={f.key}
            value={data[f.key]}
            placeholder={f.placeholder}
            rows={f.key === "worksText" ? 5 : 2}
            onChange={(e) => set(f.key, e.target.value)}
            className="input"
          />
        </section>
      ))}

      <button type="button" className="text-sm text-slate-600 underline" onClick={storeTemplate}>
        Uložit pracovníky a práce jako šablonu
      </button>

      <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-slate-200 bg-stone-100/95 px-4 py-3 backdrop-blur">
        {message && (
          <p role="status" className="text-center font-medium">
            {message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={busy} className="btn-primary" onClick={() => save(false)}>
            💾 Uložit
          </button>
          <button type="button" disabled={busy} className="btn-dark" onClick={() => save(true)}>
            🔒 Uzavřít den
          </button>
        </div>
      </div>
    </div>
  );
}
