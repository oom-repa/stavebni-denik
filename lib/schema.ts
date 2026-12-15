import { boolean, date, integer, jsonb, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { TemplatePayload } from "./diary.ts";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  investor: text("investor").notNull(),
  contractor: text("contractor").notNull(),
  siteManager: text("site_manager").notNull(),
  designer: text("designer").notNull(),
  supervisor: text("supervisor").notNull(),
  authorSupervisor: text("author_supervisor").notNull(),
  safetyCoordinator: text("safety_coordinator").notNull(),
  permitNumber: text("permit_number").notNull(),
  permitDate: date("permit_date"),
  handoverDate: date("handover_date"),
  /** Typ deníku (lib/diary-types.ts). */
  diaryType: text("diary_type").notNull().default("stavebni"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dailyRecords = pgTable("daily_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  date: date("date").notNull(),
  weather: text("weather"),
  tempAm: numeric("temp_am", { mode: "number" }),
  tempPm: numeric("temp_pm", { mode: "number" }),
  worksText: text("works_text").notNull(),
  materialsText: text("materials_text").notNull(),
  machinesText: text("machines_text").notNull(),
  testsText: text("tests_text").notNull(),
  incidentsText: text("incidents_text").notNull(),
  status: text("status").$type<"open" | "closed">().notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  /** Doba zápisu v sekundách (otevření editoru → uzavření dne). */
  entrySeconds: integer("entry_seconds"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const recordWorkers = pgTable("record_workers", {
  id: uuid("id").primaryKey().defaultRandom(),
  recordId: uuid("record_id").notNull(),
  profession: text("profession").notNull(),
  count: integer("count").notNull(),
});

export const recordAddenda = pgTable("record_addenda", {
  id: uuid("id").primaryKey().defaultRandom(),
  recordId: uuid("record_id").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const authorityRecords = pgTable("authority_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  date: date("date").notNull(),
  role: text("role").notNull(),
  person: text("person").notNull(),
  text: text("text").notNull(),
  /** Účet, který záznam zapsal (pozvaná osoba nebo vlastník deníku). */
  userId: text("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  recordId: uuid("record_id").notNull(),
  storagePath: text("storage_path").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  payload: jsonb("payload").$type<TemplatePayload>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind").$type<"chyba" | "napad" | "dojem" | "otazka">().notNull(),
  text: text("text"),
  who: text("who"),
  questionId: text("question_id"),
  question: text("question"),
  thumbsUp: boolean("thumbs_up"),
  recordId: uuid("record_id"),
  userId: text("user_id"),
  userEmail: text("user_email"),
  userRole: text("user_role"),
  od: text("od"),
  context: jsonb("context").$type<Record<string, string>>().notNull(),
  githubIssueUrl: text("github_issue_url"),
});

export const paidInterest = pgTable("paid_interest", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  event: text("event").$type<"zobrazeni" | "zajem">().notNull(),
  source: text("source"),
  diaryType: text("diary_type"),
  email: text("email"),
  note: text("note"),
  userId: text("user_id"),
  od: text("od"),
});

export const projectMembers = pgTable("project_members", {
  projectId: uuid("project_id").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull().default(""),
  userEmail: text("user_email").notNull().default(""),
  role: text("role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectInvites = pgTable("project_invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  role: text("role").notNull(),
  email: text("email").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedBy: text("accepted_by"),
});

export const signatures = pgTable("signatures", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  subject: text("subject").$type<"den" | "dodatek" | "opravnena-osoba">().notNull(),
  subjectId: uuid("subject_id").notNull(),
  userId: text("user_id").notNull(),
  signerName: text("signer_name").notNull(),
  signerRole: text("signer_role").notNull(),
  contentHash: text("content_hash").notNull(),
  method: text("method").notNull().default("prosty"),
  qualifiedSignature: text("qualified_signature"),
  signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
});
