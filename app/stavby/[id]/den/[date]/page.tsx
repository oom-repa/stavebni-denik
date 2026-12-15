import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addAddendum } from "@/app/actions";
import { AddendumForm } from "@/components/addendum-form";
import { CloseDayQuestion } from "@/components/feedback";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoUploader } from "@/components/photo-uploader";
import { RecordEditor } from "@/components/record-editor";
import { SignatureLine } from "@/components/signature-line";
import {
  getAddenda,
  getCloseDayAnswer,
  getPhotos,
  getRecord,
  getSignatures,
  getWorkers,
  projectAccess,
  toRecordData,
} from "@/lib/data";
import { db } from "@/lib/db";
import { addDays, EMPTY_RECORD, formatDate, isDate, weekdayName } from "@/lib/diary";
import { diaryType, tempsSummary, type DiaryType } from "@/lib/diary-types";
import { formatDuration } from "@/lib/feedback";
import { addendumHash, recordHash } from "@/lib/signature";
import { templates } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function DayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; date: string }>;
  searchParams: Promise<{ uzavreno?: string }>;
}) {
  const { id, date } = await params;
  const justClosed = (await searchParams).uzavreno === "1";
  const { user, project, isOwner, role } = await projectAccess(id);
  if (!isDate(date)) notFound();
  const record = await getRecord(project.id, date);
  const [workers, photoRows, addenda, answer] = record
    ? await Promise.all([getWorkers(record.id), getPhotos(record.id), getAddenda(record.id), getCloseDayAnswer(record.id)])
    : [[], [], [], null];
  const photoUrls = await Promise.all(photoRows.map((p) => downloadUrl(p.storagePath)));
  const signed = record ? await getSignatures([record.id, ...addenda.map((a) => a.id)]) : new Map();
  const closed = record?.status === "closed";
  const base = `/stavby/${project.id}`;
  const type = diaryType(project.diaryType);

  return (
    <div className="space-y-4">
      <Link href={base} className="text-slate-600">
        ← {project.name}
      </Link>
      <div className="flex items-center justify-between gap-2">
        <Link href={`${base}/den/${addDays(date, -1)}`} className="btn" aria-label="Předchozí den">
          ←
        </Link>
        <div className="text-center">
          <h1 className="text-2xl font-bold">{formatDate(date)}</h1>
          <p className="text-slate-500">{weekdayName(date)}</p>
        </div>
        <Link href={`${base}/den/${addDays(date, 1)}`} className="btn" aria-label="Další den">
          →
        </Link>
      </div>

      <p
        data-testid="record-status"
        className={`rounded-xl px-4 py-2 text-center font-semibold ${
          closed ? "bg-slate-800 text-white" : record ? "bg-amber-300" : "bg-red-100 text-red-800"
        }`}
      >
        {closed
          ? `🔒 Uzavřeno ${record.closedAt!.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })} – jen dodatky`
          : record
            ? "✏️ Otevřený záznam"
            : "Zatím nezapsáno"}
      </p>

      {!isOwner && (
        <p className="card bg-sky-50 text-slate-700">
          Jste v deníku jako <b>{role}</b>: záznam vidíte, vlastní záznam zapíšete v části{" "}
          <Link href={`${base}/opravnene-osoby`} className="font-semibold underline">
            Záznamy oprávněných osob
          </Link>
          .
        </p>
      )}

      {closed && justClosed && !answer && <CloseDayQuestion recordId={record.id} entrySeconds={record.entrySeconds} />}

      {closed || (!isOwner && record) ? (
        <ClosedRecord
          type={type}
          data={toRecordData(record, workers)}
          entrySeconds={record.entrySeconds}
          answer={answer}
          signature={
            closed ? (
              <SignatureLine signature={signed.get(record.id)} expectedHash={recordHash(record, workers)} />
            ) : (
              <p className="text-sm text-slate-500">Rozpracovaný záznam, zatím nepodepsaný.</p>
            )
          }
        />
      ) : !isOwner ? null : (
        <RecordEditor
          type={type}
          projectId={project.id}
          date={date}
          initial={record ? toRecordData(record, workers) : EMPTY_RECORD}
          templates={await db()
            .select({ id: templates.id, name: templates.name, payload: templates.payload })
            .from(templates)
            .where(eq(templates.userId, user.id))
            .orderBy(asc(templates.name))}
        />
      )}

      <section className="card space-y-3">
        <h2 className="font-semibold">Fotky ({photoUrls.length})</h2>
        <PhotoGrid urls={photoUrls} />
        {!closed && isOwner && <PhotoUploader projectId={project.id} date={date} />}
      </section>

      {closed && (
        <section className="card space-y-3">
          <h2 className="font-semibold">Dodatky</h2>
          {addenda.length === 0 && <p className="text-slate-500">Žádné dodatky.</p>}
          {addenda.map((a) => (
            <div key={a.id} className="border-l-4 border-amber-400 pl-3">
              <p className="text-sm text-slate-500">{a.createdAt.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}</p>
              <p className="whitespace-pre-wrap">{a.text}</p>
              <SignatureLine signature={signed.get(a.id)} expectedHash={addendumHash({ date, text: a.text })} />
            </div>
          ))}
          {isOwner && <AddendumForm action={addAddendum.bind(null, project.id, date)} />}
        </section>
      )}
    </div>
  );
}

function ClosedRecord({
  type,
  data,
  entrySeconds,
  answer,
  signature,
}: {
  signature: React.ReactNode;
  type: DiaryType;
  data: ReturnType<typeof toRecordData>;
  entrySeconds: number | null;
  answer: { thumbsUp: boolean | null; text: string | null } | null;
}) {
  const rows: [string, string][] = type.texts.map((f) => [f.label, data[f.key]]);
  return (
    <section className="card space-y-3 bg-slate-50">
      {type.weather ? (
        <p>
          <b>Počasí:</b> {data.weather || "–"}, {tempsSummary(type, data.tempAm, data.tempPm)}
        </p>
      ) : (
        type.temps && (
          <p>
            <b>Teploty:</b> {tempsSummary(type, data.tempAm, data.tempPm)}
          </p>
        )
      )}
      <p>
        <b>{type.workers.title}:</b> {data.workers.map((w) => `${w.profession} ${w.count}×`).join(", ") || "–"}
      </p>
      {rows.map(([label, text]) => (
        <div key={label}>
          <h3 className="font-semibold">{label}</h3>
          <p className="whitespace-pre-wrap text-slate-700">{text || "–"}</p>
        </div>
      ))}
      {signature}
      {(entrySeconds != null || answer) && (
        <p data-testid="entry-time" className="border-t border-slate-200 pt-3 text-sm text-slate-500">
          {entrySeconds != null && <>⏱ Zápis trval {formatDuration(entrySeconds)}. </>}
          {answer && (
            <>
              Hodnocení zapisujícího: {answer.thumbsUp === true ? "👍" : answer.thumbsUp === false ? "👎" : ""}{" "}
              {answer.text}
            </>
          )}
        </p>
      )}
    </section>
  );
}
