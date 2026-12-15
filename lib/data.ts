import { and, asc, desc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { RecordData } from "@/lib/diary";
import { diaryType } from "@/lib/diary-types";
import { QUESTIONS } from "@/lib/feedback";
import {
  authorityRecords,
  dailyRecords,
  feedback,
  photos,
  projectInvites,
  projectMembers,
  projects,
  recordAddenda,
  recordWorkers,
  signatures,
} from "@/lib/schema";

// Čtení dat. Vše jde přes projectAccess() / ownedProject(): cizí nebo neexistující deník = 404.

export type Project = typeof projects.$inferSelect;
export type DailyRecord = typeof dailyRecords.$inferSelect;
export type Signature = typeof signatures.$inferSelect;

/**
 * Přístup k deníku: vlastník (vede deník) nebo pozvaná osoba (dozor, kontrola).
 * `role` je role v deníku, pod kterou se podepisuje.
 */
export async function projectAccess(projectId: string) {
  const user = await requireUser();
  if (!/^[0-9a-f-]{36}$/.test(projectId)) notFound();
  const [project] = await db().select().from(projects).where(eq(projects.id, projectId));
  if (!project) notFound();
  if (project.userId === user.id) {
    return { user, project, isOwner: true, role: diaryType(project.diaryType).ownerRole };
  }
  const [member] = await db()
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, project.id), eq(projectMembers.userId, user.id)));
  if (!member) notFound();
  return { user, project, isOwner: false, role: member.role };
}

/** Jen pro vlastníka deníku (zápis dne, identifikační list, pozvánky); jinak 404. */
export async function ownedProject(projectId: string) {
  const access = await projectAccess(projectId);
  if (!access.isOwner) notFound();
  return access;
}

/** Jméno pro podpis: jméno účtu, jinak e-mail. */
export function signerName(user: { name?: string | null; email: string }) {
  return user.name?.trim() || user.email;
}

export async function getSignatures(subjectIds: string[]) {
  if (!subjectIds.length) return new Map<string, Signature>();
  const rows = await db().select().from(signatures).where(inArray(signatures.subjectId, subjectIds));
  return new Map(rows.map((r) => [r.subjectId, r]));
}

export async function getMembers(projectId: string) {
  return db().select().from(projectMembers).where(eq(projectMembers.projectId, projectId)).orderBy(asc(projectMembers.createdAt));
}

export async function getOpenInvites(projectId: string) {
  return db()
    .select()
    .from(projectInvites)
    .where(and(eq(projectInvites.projectId, projectId), sql`${projectInvites.acceptedAt} IS NULL`))
    .orderBy(desc(projectInvites.createdAt));
}

export async function getRecord(projectId: string, date: string) {
  const [record] = await db()
    .select()
    .from(dailyRecords)
    .where(and(eq(dailyRecords.projectId, projectId), eq(dailyRecords.date, date)));
  return record ?? null;
}

export async function getWorkers(recordId: string) {
  return db()
    .select({ profession: recordWorkers.profession, count: recordWorkers.count })
    .from(recordWorkers)
    .where(eq(recordWorkers.recordId, recordId))
    .orderBy(asc(recordWorkers.profession));
}

export async function getPhotos(recordId: string) {
  return db().select().from(photos).where(eq(photos.recordId, recordId)).orderBy(asc(photos.createdAt));
}

export async function getAddenda(recordId: string) {
  return db().select().from(recordAddenda).where(eq(recordAddenda.recordId, recordId)).orderBy(asc(recordAddenda.createdAt));
}

/** Poslední odpověď na otázku po uzavření dne (palec a věta), nebo null. */
export async function getCloseDayAnswer(recordId: string) {
  const [row] = await db()
    .select({ thumbsUp: feedback.thumbsUp, text: feedback.text })
    .from(feedback)
    .where(and(eq(feedback.recordId, recordId), eq(feedback.questionId, QUESTIONS.closeDay.id)))
    .orderBy(desc(feedback.createdAt))
    .limit(1);
  return row ?? null;
}

/** Převede uložený záznam do tvaru formuláře. */
export function toRecordData(record: DailyRecord, workers: { profession: string; count: number }[]): RecordData {
  return {
    weather: record.weather ?? "",
    tempAm: record.tempAm?.toString() ?? "",
    tempPm: record.tempPm?.toString() ?? "",
    workers,
    worksText: record.worksText,
    materialsText: record.materialsText,
    machinesText: record.machinesText,
    testsText: record.testsText,
    incidentsText: record.incidentsText,
  };
}

/** Nejbližší dřívější záznam stavby (pro „zkopírovat včerejšek“). */
export async function previousRecord(projectId: string, date: string) {
  const [record] = await db()
    .select()
    .from(dailyRecords)
    .where(and(eq(dailyRecords.projectId, projectId), lt(dailyRecords.date, date)))
    .orderBy(desc(dailyRecords.date))
    .limit(1);
  return record ?? null;
}

/** Stav záznamů v období (pro kalendář a seznam dnů). */
export async function recordStatuses(projectId: string, from: string, to: string) {
  const rows = await db()
    .select({ date: dailyRecords.date, status: dailyRecords.status })
    .from(dailyRecords)
    .where(and(eq(dailyRecords.projectId, projectId), gte(dailyRecords.date, from), lte(dailyRecords.date, to)));
  return new Map(rows.map((r) => [r.date, r.status]));
}

/** Fulltext bez ohledu na diakritiku a velikost písmen ve všech textech záznamu i v dodatcích. */
export async function searchRecords(projectId: string, query: string) {
  const pattern = `%${query.replace(/[%_\\]/g, "\\$&")}%`;
  const match = (column: unknown) => sql`unaccent(${column}) ILIKE unaccent(${pattern})`;
  return db()
    .selectDistinct({ date: dailyRecords.date, status: dailyRecords.status, worksText: dailyRecords.worksText })
    .from(dailyRecords)
    .leftJoin(recordAddenda, eq(recordAddenda.recordId, dailyRecords.id))
    .where(
      and(
        eq(dailyRecords.projectId, projectId),
        sql`(${match(dailyRecords.worksText)} OR ${match(dailyRecords.materialsText)} OR ${match(dailyRecords.machinesText)}
          OR ${match(dailyRecords.testsText)} OR ${match(dailyRecords.incidentsText)} OR ${match(recordAddenda.text)})`,
      ),
    )
    .orderBy(desc(dailyRecords.date));
}

export async function getAuthorityRecords(projectId: string, from?: string, to?: string) {
  return db()
    .select()
    .from(authorityRecords)
    .where(
      and(
        eq(authorityRecords.projectId, projectId),
        from ? gte(authorityRecords.date, from) : undefined,
        to ? lte(authorityRecords.date, to) : undefined,
      ),
    )
    .orderBy(desc(authorityRecords.date), desc(authorityRecords.createdAt));
}

/** Kompletní obsah deníku za období (pro export PDF). */
export async function diaryForExport(projectId: string, from: string, to: string) {
  const records = await db()
    .select()
    .from(dailyRecords)
    .where(and(eq(dailyRecords.projectId, projectId), gte(dailyRecords.date, from), lte(dailyRecords.date, to)))
    .orderBy(asc(dailyRecords.date));
  const ids = records.map((r) => r.id);
  const [workers, addenda, photoRows] = ids.length
    ? await Promise.all([
        db().select().from(recordWorkers).where(inArray(recordWorkers.recordId, ids)),
        db().select().from(recordAddenda).where(inArray(recordAddenda.recordId, ids)).orderBy(asc(recordAddenda.createdAt)),
        db().select().from(photos).where(inArray(photos.recordId, ids)).orderBy(asc(photos.createdAt)),
      ])
    : [[], [], []];
  const authority = (await getAuthorityRecords(projectId, from, to)).reverse();
  const signed = await getSignatures([...ids, ...addenda.map((a) => a.id), ...authority.map((a) => a.id)]);
  return {
    signatures: signed,
    records: records.map((r) => ({
      ...r,
      workers: workers.filter((w) => w.recordId === r.id),
      addenda: addenda.filter((a) => a.recordId === r.id),
      photos: photoRows.filter((p) => p.recordId === r.id),
    })),
    authority,
  };
}
