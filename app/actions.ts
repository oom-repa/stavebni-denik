"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser, requireUser } from "@/lib/auth";
import { getRecord, getWorkers, ownedProject, previousRecord, projectAccess, signerName, toRecordData } from "@/lib/data";
import { db } from "@/lib/db";
import { cleanWorkers, isDate, parseTemp, WEATHER, type RecordData, type TemplatePayload } from "@/lib/diary";
import { DEFAULT_DIARY_TYPE, diaryType, isDiaryType } from "@/lib/diary-types";
import {
  authorityRecords,
  dailyRecords,
  paidInterest,
  photos,
  projectInvites,
  projectMembers,
  projects,
  recordAddenda,
  recordWorkers,
  signatures,
  templates,
} from "@/lib/schema";
import { addendumHash, authorityHash, recordHash } from "@/lib/signature";
import { photoKey, uploadUrl } from "@/lib/storage";

// Server actions. Každá si ověří přihlášení a vlastnictví stavby (ownedProject → 404 u cizí).

type ProjectValues = Partial<Omit<typeof projects.$inferInsert, "userId" | "id" | "createdAt">>;

const EMPTY_PROJECT = {
  name: "",
  location: "",
  investor: "",
  contractor: "",
  siteManager: "",
  designer: "",
  supervisor: "",
  authorSupervisor: "",
  safetyCoordinator: "",
  permitNumber: "",
};

/** Hodnoty identifikačního listu – jen pole, která typ deníku má (ostatní zůstanou beze změny). */
function projectValues(form: FormData, typeId: string): ProjectValues {
  const values: Record<string, string | null> = {};
  for (const field of diaryType(typeId).projectFields) {
    const value = String(form.get(field.key) ?? "").trim();
    values[field.key] = field.type === "date" ? (isDate(value) ? value : null) : value;
  }
  return values as ProjectValues;
}

export async function createProject(form: FormData) {
  const user = await requireUser();
  const requested = String(form.get("diaryType") ?? "");
  const type = isDiaryType(requested) ? requested : DEFAULT_DIARY_TYPE;
  const [project] = await db()
    .insert(projects)
    .values({ ...EMPTY_PROJECT, ...projectValues(form, type), diaryType: type, userId: user.id })
    .returning();
  redirect(`/stavby/${project.id}`);
}

export async function updateProject(projectId: string, form: FormData) {
  const { project } = await ownedProject(projectId);
  await db().update(projects).set(projectValues(form, project.diaryType)).where(eq(projects.id, project.id));
  revalidatePath(`/stavby/${project.id}`);
  redirect(`/stavby/${project.id}`);
}

/** Otevřený záznam dne (založí prázdný, když ještě není). Uzavřený den měnit nejde. */
async function openRecord(projectId: string, date: string) {
  if (!isDate(date)) throw new Error("Neplatné datum");
  const { user, project, role } = await ownedProject(projectId);
  await db().insert(dailyRecords).values({
    projectId: project.id,
    date,
    worksText: "",
    materialsText: "",
    machinesText: "",
    testsText: "",
    incidentsText: "",
    status: "open",
  }).onConflictDoNothing();
  const record = (await getRecord(project.id, date))!;
  if (record.status === "closed") throw new Error("Den je uzavřený – lze přidat jen dodatek.");
  return { user, project, record, role };
}

/** Uloží záznam; při uzavření dne zapíše i změřenou dobu zápisu (sekundy od otevření editoru). */
export async function saveRecord(projectId: string, date: string, data: RecordData, close = false, entrySeconds?: number) {
  const { user, project, record, role } = await openRecord(projectId, date);
  const values = {
    weather: (WEATHER as readonly string[]).includes(data.weather) ? data.weather : null,
    tempAm: parseTemp(data.tempAm),
    tempPm: parseTemp(data.tempPm),
    worksText: data.worksText.trim(),
    materialsText: data.materialsText.trim(),
    machinesText: data.machinesText.trim(),
    testsText: data.testsText.trim(),
    incidentsText: data.incidentsText.trim(),
  };
  const workers = cleanWorkers(data.workers);
  await db().transaction(async (tx) => {
    await tx
      .update(dailyRecords)
      .set({
        ...values,
        updatedAt: new Date(),
        ...(close
          ? {
              status: "closed" as const,
              closedAt: new Date(),
              entrySeconds:
                Number.isFinite(entrySeconds) && entrySeconds! >= 0 ? Math.min(Math.round(entrySeconds!), 86_400) : null,
            }
          : {}),
      })
      .where(eq(dailyRecords.id, record.id));
    await tx.delete(recordWorkers).where(eq(recordWorkers.recordId, record.id));
    if (workers.length) await tx.insert(recordWorkers).values(workers.map((w) => ({ ...w, recordId: record.id })));
    // Uzavření dne = podpis: kdo, kdy a otisk obsahu.
    if (close) {
      await tx.insert(signatures).values({
        projectId: project.id,
        subject: "den",
        subjectId: record.id,
        userId: user.id,
        signerName: signerName(user),
        signerRole: role,
        contentHash: recordHash({ date, ...values }, workers),
      });
    }
  });
  revalidatePath(`/stavby/${project.id}`);
}

/** Připraví nahrání fotek (už zmenšených v prohlížeči): vrátí klíče a presigned URL. Do DB zatím nic. */
export async function preparePhotoUploads(projectId: string, date: string, count: number) {
  const { user, project } = await openRecord(projectId, date);
  return Promise.all(
    Array.from({ length: Math.min(count, 20) }, async () => {
      const key = photoKey(user.id, project.id, date);
      return { key, url: await uploadUrl(key) };
    }),
  );
}

/** Zapíše k záznamu fotky, které se opravdu nahrály (klíče musí patřit k této stavbě a dni). */
export async function confirmPhotoUploads(projectId: string, date: string, keys: string[]) {
  const { user, project, record } = await openRecord(projectId, date);
  const prefix = `${user.id}/${project.id}/${date}/`;
  const valid = keys.filter((key) => key.startsWith(prefix)).slice(0, 20);
  if (valid.length) await db().insert(photos).values(valid.map((key) => ({ recordId: record.id, storagePath: key })));
  revalidatePath(`/stavby/${project.id}/den/${date}`);
}

export async function addAddendum(projectId: string, date: string, form: FormData) {
  const { user, project, role } = await ownedProject(projectId);
  const record = await getRecord(project.id, date);
  const text = String(form.get("text") ?? "").trim();
  if (!record || !text) return;
  await db().transaction(async (tx) => {
    const [addendum] = await tx.insert(recordAddenda).values({ recordId: record.id, text }).returning();
    await tx.insert(signatures).values({
      projectId: project.id,
      subject: "dodatek",
      subjectId: addendum.id,
      userId: user.id,
      signerName: signerName(user),
      signerRole: role,
      contentHash: addendumHash({ date, text }),
    });
  });
  revalidatePath(`/stavby/${project.id}/den/${date}`);
}

/** Data posledního zapsaného dne před tímto dnem (pro „zkopírovat včerejšek“). */
export async function previousDay(projectId: string, date: string): Promise<{ date: string; data: RecordData } | null> {
  const { project } = await ownedProject(projectId);
  const record = await previousRecord(project.id, date);
  if (!record) return null;
  return { date: record.date, data: toRecordData(record, await getWorkers(record.id)) };
}

export async function saveTemplate(name: string, payload: TemplatePayload) {
  const user = await requireUser();
  const [template] = await db()
    .insert(templates)
    .values({
      userId: user.id,
      name: name.trim() || "Šablona",
      payload: { ...payload, workers: cleanWorkers(payload.workers) },
    })
    .returning();
  return { id: template.id, name: template.name, payload: template.payload };
}

export async function deleteTemplate(templateId: string) {
  const user = await requireUser();
  await db().delete(templates).where(and(eq(templates.id, templateId), eq(templates.userId, user.id)));
}

/**
 * Záznam oprávněné osoby. Pozvaná osoba zapisuje pod svým účtem a svou rolí; vlastník deníku
 * může zapsat i za jinou osobu (podpis pak nese jeho účet). Záznam se hned podepíše.
 */
export async function addAuthorityRecord(projectId: string, form: FormData) {
  const { user, project, isOwner, role: accessRole } = await projectAccess(projectId);
  const date = String(form.get("date") ?? "");
  const role = isOwner ? String(form.get("role") ?? "") : accessRole;
  const person = isOwner ? String(form.get("person") ?? "").trim() : signerName(user);
  const text = String(form.get("text") ?? "").trim();
  if (!isDate(date) || !person || !text) return;
  if (isOwner && !diaryType(project.diaryType).authorityRoles.includes(role)) return;
  await db().transaction(async (tx) => {
    const [row] = await tx
      .insert(authorityRecords)
      .values({ projectId: project.id, date, role, person, text, userId: user.id })
      .returning();
    await tx.insert(signatures).values({
      projectId: project.id,
      subject: "opravnena-osoba",
      subjectId: row.id,
      userId: user.id,
      signerName: signerName(user),
      signerRole: accessRole,
      contentHash: authorityHash({ date, role, person, text }),
    });
  });
  revalidatePath(`/stavby/${project.id}/opravnene-osoby`);
}

/** Pozvánka odkazem pro další osobu v deníku (dozor, kontrola). E-mail jí povolí registraci. */
export async function createInvite(projectId: string, form: FormData) {
  const { project } = await ownedProject(projectId);
  const role = String(form.get("role") ?? "");
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  if (!diaryType(project.diaryType).authorityRoles.includes(role)) return;
  await db().insert(projectInvites).values({ projectId: project.id, role, email });
  revalidatePath(`/stavby/${project.id}/lide`);
}

/** Přijetí pozvánky přihlášeným uživatelem: stane se členem deníku s rolí z pozvánky. */
export async function acceptInvite(inviteId: string) {
  const user = await requireUser();
  if (!/^[0-9a-f-]{36}$/.test(inviteId)) return;
  const [invite] = await db().select().from(projectInvites).where(eq(projectInvites.id, inviteId));
  if (!invite || (invite.acceptedBy && invite.acceptedBy !== user.id)) return;
  const [project] = await db().select({ userId: projects.userId }).from(projects).where(eq(projects.id, invite.projectId));
  if (project && project.userId !== user.id) {
    await db()
      .insert(projectMembers)
      .values({ projectId: invite.projectId, userId: user.id, userName: signerName(user), userEmail: user.email, role: invite.role })
      .onConflictDoNothing();
    await db()
      .update(projectInvites)
      .set({ acceptedAt: new Date(), acceptedBy: user.id })
      .where(eq(projectInvites.id, invite.id));
  }
  redirect(`/stavby/${invite.projectId}`);
}

/** Zájem o placenou verzi (fake door): jen uloží zájem, nic se neplatí. */
export async function registerPaidInterest(_state: { done: boolean }, form: FormData) {
  const user = await currentUser();
  const str = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max) || null;
  const type = str("diaryType", 40);
  await db()
    .insert(paidInterest)
    .values({
      event: "zajem",
      source: str("source", 40),
      diaryType: type,
      email: str("email", 200) ?? user?.email ?? null,
      note: str("note", 2000),
      userId: user?.id ?? null,
      od: decodeURIComponent((await cookies()).get("od")?.value ?? "").slice(0, 100) || null,
    });
  return { done: true };
}
