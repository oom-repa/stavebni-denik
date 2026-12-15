import Link from "next/link";
import { ExportForm } from "@/components/feedback";
import { projectAccess, recordStatuses, searchRecords } from "@/lib/data";
import { diaryType } from "@/lib/diary-types";
import {
  addMonths,
  dayStatus,
  formatDate,
  monthDays,
  monthName,
  STATUS_LABEL,
  today,
  weekdayName,
  type DayStatus,
} from "@/lib/diary";

const CELL: Record<DayStatus, string> = {
  closed: "bg-slate-800 text-white",
  open: "bg-amber-300",
  missing: "bg-red-100 text-red-800 ring-2 ring-red-400",
  free: "bg-stone-100 text-slate-400",
  future: "text-slate-300",
  before: "text-slate-300",
};

const BADGE: Record<DayStatus, string> = {
  closed: "bg-slate-800 text-white",
  open: "bg-amber-300",
  missing: "bg-red-600 text-white",
  free: "bg-stone-200 text-slate-500",
  future: "",
  before: "",
};

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mesic?: string; q?: string }>;
}) {
  const { project, isOwner, role } = await projectAccess((await params).id);
  const { mesic, q } = await searchParams;
  const todayDate = today();
  const month = mesic && /^\d{4}-\d{2}$/.test(mesic) ? mesic : todayDate.slice(0, 7);
  const days = monthDays(month);
  const start = project.handoverDate ?? project.createdAt.toISOString().slice(0, 10);
  const statuses = await recordStatuses(project.id, days[0], days[days.length - 1]);
  const status = (d: string) => dayStatus(d, statuses, start, todayDate);
  const listed = days.filter((d) => !["future", "before"].includes(status(d))).reverse();
  const missing = listed.filter((d) => status(d) === "missing").length;
  const results = q?.trim() ? await searchRecords(project.id, q.trim()) : null;
  const base = `/stavby/${project.id}`;
  const type = diaryType(project.diaryType);
  const firstWeekday = (new Date(`${days[0]}T12:00:00Z`).getUTCDay() + 6) % 7; // pondělí = 0

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{project.name}</h1>
        <p className="text-slate-600">{project.location}</p>
        <p className="text-sm text-slate-500">{type.name}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-amber-800 underline">
          {isOwner && <Link href={`${base}/upravit`}>{type.unit.identification}</Link>}
          <Link href={`${base}/opravnene-osoby`}>Záznamy oprávněných osob</Link>
          <Link href={`${base}/lide`}>{isOwner ? "Lidé a pozvánky" : "Lidé v deníku"}</Link>
        </div>
      </div>

      {isOwner ? (
        <Link href={`${base}/den/${todayDate}`} className="btn-primary w-full py-4 text-lg">
          ✏️ Zapsat dnešek ({formatDate(todayDate)})
        </Link>
      ) : (
        <Link href={`${base}/opravnene-osoby`} className="btn-primary w-full py-4 text-lg">
          ✍️ Zapsat záznam ({role})
        </Link>
      )}

      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Hledat v záznamech…" className="input" />
        <button className="btn-dark">Hledat</button>
      </form>

      {results ? (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">
            Nalezeno: {results.length} {results.length === 1 ? "den" : results.length > 1 && results.length < 5 ? "dny" : "dní"}{" "}
            <Link href={base} className="text-sm font-normal text-slate-500 underline">
              zrušit hledání
            </Link>
          </h2>
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.date}>
                <Link href={`${base}/den/${r.date}`} className="card block">
                  <span className="font-semibold">{formatDate(r.date)}</span>{" "}
                  <span className={`rounded px-2 text-sm ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  <p className="line-clamp-2 text-slate-600">{r.worksText}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <Link href={`${base}?mesic=${addMonths(month, -1)}`} className="btn" aria-label="Předchozí měsíc">
                ←
              </Link>
              <h2 className="text-lg font-semibold capitalize">{monthName(month)}</h2>
              <Link href={`${base}?mesic=${addMonths(month, 1)}`} className="btn" aria-label="Další měsíc">
                →
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {["po", "út", "st", "čt", "pá", "so", "ne"].map((d) => (
                <div key={d} className="text-slate-500">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstWeekday }, (_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {days.map((d) => (
                <Link
                  key={d}
                  href={`${base}/den/${d}`}
                  data-status={status(d)}
                  className={`rounded-lg py-2 font-medium ${CELL[status(d)]}`}
                >
                  {Number(d.slice(8))}
                </Link>
              ))}
            </div>
            <p className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
              <span><span className="inline-block size-3 rounded bg-amber-300" /> zapsáno</span>
              <span><span className="inline-block size-3 rounded bg-slate-800" /> uzavřeno</span>
              <span><span className="inline-block size-3 rounded bg-red-400" /> chybí zápis</span>
            </p>
            {missing > 0 && (
              <p className="mt-2 font-semibold text-red-700">
                ⚠️ Nezapsané pracovní dny v tomto měsíci: {missing}
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Dny</h2>
            <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {listed.map((d) => (
                <li key={d}>
                  <Link href={`${base}/den/${d}`} className="flex items-center justify-between px-4 py-3">
                    <span>
                      {formatDate(d)} <span className="text-sm text-slate-500">{weekdayName(d)}</span>
                    </span>
                    <span className={`rounded px-2 text-sm ${BADGE[status(d)]}`}>{STATUS_LABEL[status(d)]}</span>
                  </Link>
                </li>
              ))}
              {listed.length === 0 && <li className="px-4 py-3 text-slate-500">V tomto měsíci nic.</li>}
            </ul>
          </section>
        </>
      )}

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Export do PDF</h2>
        <ExportForm action={`/api/stavby/${project.id}/export`} from={days[0]} to={days[days.length - 1]} />
        <p className="text-sm text-slate-500">
          {type.unit.identification}, záznamy chronologicky, záznamy oprávněných osob a fotky jako přílohy.
        </p>
      </section>
    </div>
  );
}
