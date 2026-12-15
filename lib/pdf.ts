import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { diaryForExport, Project } from "@/lib/data";
import { formatDate, weekdayName } from "@/lib/diary";
import { diaryType, tempsSummary } from "@/lib/diary-types";
import { shortHash } from "@/lib/signature";
import { wrapText } from "@/lib/wrap";

// Tiskové PDF deníku: identifikační list, záznamy chronologicky (vč. dodatků a záznamů
// oprávněných osob) a na konci fotky jako přílohy. Generuje se na serveru knihovnou pdf-lib.

type Diary = Awaited<ReturnType<typeof diaryForExport>>;

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 50;
const WIDTH = A4[0] - 2 * MARGIN;
const GREY = rgb(0.4, 0.4, 0.4);

class Writer {
  page!: PDFPage;
  y = 0;
  pdf: PDFDocument;
  font: PDFFont;
  bold: PDFFont;

  constructor(pdf: PDFDocument, font: PDFFont, bold: PDFFont) {
    this.pdf = pdf;
    this.font = font;
    this.bold = bold;
    this.newPage();
  }

  newPage() {
    this.page = this.pdf.addPage(A4);
    this.y = A4[1] - MARGIN;
  }

  ensure(height: number) {
    if (this.y - height < MARGIN) this.newPage();
  }

  text(text: string, { size = 10, bold = false, indent = 0, color = rgb(0, 0, 0) } = {}) {
    const font = bold ? this.bold : this.font;
    for (const line of wrapText(text, WIDTH - indent, (s) => font.widthOfTextAtSize(s, size))) {
      this.ensure(size * 1.4);
      this.y -= size * 1.4;
      this.page.drawText(line, { x: MARGIN + indent, y: this.y, size, font, color });
    }
  }

  gap(height = 8) {
    this.y -= height;
  }

  rule() {
    this.ensure(10);
    this.y -= 6;
    this.page.drawLine({ start: { x: MARGIN, y: this.y }, end: { x: A4[0] - MARGIN, y: this.y }, thickness: 0.5, color: GREY });
    this.y -= 4;
  }
}

const temp = (t: number | null) => (t === null ? "–" : String(t).replace(".", ","));
const prague = (d: Date) => d.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" });
const signedText = (s: { signerName: string; signerRole: string; signedAt: Date; contentHash: string } | undefined) =>
  s ? `Podepsal(a): ${s.signerName} (${s.signerRole}), ${prague(s.signedAt)}, otisk SHA-256 ${shortHash(s.contentHash)}…` : "Bez podpisu";

export async function buildDiaryPdf(
  project: Project,
  from: string,
  to: string,
  diary: Diary,
  readPhoto: (key: string) => Promise<Uint8Array>,
) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontDir = path.join(process.cwd(), "fonts");
  const font = await pdf.embedFont(await readFile(path.join(fontDir, "LiberationSans-Regular.ttf")), { subset: true });
  const bold = await pdf.embedFont(await readFile(path.join(fontDir, "LiberationSans-Bold.ttf")), { subset: true });
  const type = diaryType(project.diaryType);
  pdf.setTitle(`${type.name} – ${project.name}`);
  const w = new Writer(pdf, font, bold);

  // Identifikační list
  w.text(type.pdfTitle, { size: 22, bold: true });
  w.text(project.name, { size: 16 });
  w.text(`Období ${formatDate(from)} – ${formatDate(to)}`, { color: GREY });
  w.gap(16);
  w.text(type.unit.identification, { size: 14, bold: true });
  w.rule();
  for (const f of type.projectFields) {
    const value = project[f.key];
    w.text(`${f.label}: ${value ? (f.type === "date" ? formatDate(String(value)) : String(value)) : "–"}`, { size: 11 });
  }
  w.gap(12);
  w.text(
    "Podpisy: uzavřený den, dodatek i záznam oprávněné osoby nese prostý elektronický podpis – přihlášený účet, čas a otisk obsahu (SHA-256). Kvalifikovaný elektronický podpis zatím není.",
    { size: 9, color: GREY },
  );

  // Fotky načteme předem. Chybějící v úložišti (nepovedené nahrání) se přeskočí, export kvůli ní nespadne.
  const photoBytes = new Map<string, Uint8Array>();
  await Promise.all(
    diary.records
      .flatMap((r) => r.photos)
      .map((p) =>
        readPhoto(p.storagePath).then(
          (bytes) => photoBytes.set(p.storagePath, bytes),
          (error) => console.error("Fotka chybí v úložišti", p.storagePath, error),
        ),
      ),
  );

  // Záznamy chronologicky; přílohy se číslují v pořadí fotek
  const attachments: { bytes: Uint8Array; caption: string }[] = [];
  const dates = [...new Set([...diary.records.map((r) => r.date), ...diary.authority.map((a) => a.date)])].sort();
  w.newPage();
  w.text("Denní záznamy", { size: 16, bold: true });
  if (dates.length === 0) w.text("V období nejsou žádné záznamy.", { color: GREY });

  for (const date of dates) {
    const record = diary.records.find((r) => r.date === date);
    w.ensure(80);
    w.rule();
    w.text(`${formatDate(date)} (${weekdayName(date)})`, { size: 13, bold: true });
    if (record) {
      w.text(
        record.status === "closed" ? `Uzavřeno ${prague(record.closedAt!)}` : "Neuzavřený záznam",
        { size: 9, color: GREY },
      );
      const temps = tempsSummary(type, temp(record.tempAm), temp(record.tempPm));
      if (type.weather) w.text(`Počasí: ${record.weather ?? "–"}${temps ? `, ${temps}` : ""}`);
      else if (temps) w.text(`Teploty: ${temps}`);
      w.text(`${type.workers.title}: ${record.workers.map((x) => `${x.profession} ${x.count}×`).join(", ") || "–"}`);
      for (const { label, key } of type.texts) {
        const text = record[key];
        if (!text) continue;
        w.text(label, { bold: true });
        w.text(text, { indent: 10 });
      }
      const photos = record.photos.filter((p) => photoBytes.has(p.storagePath));
      if (photos.length) {
        const first = attachments.length + 1;
        photos.forEach((p, i) =>
          attachments.push({ bytes: photoBytes.get(p.storagePath)!, caption: `Příloha ${first + i} – ${formatDate(date)}` }),
        );
        w.text(`Fotodokumentace: přílohy ${first}–${attachments.length}`, { color: GREY });
      }
      if (record.status === "closed") w.text(signedText(diary.signatures.get(record.id)), { size: 9, color: GREY });
      for (const a of record.addenda) {
        w.text(`Dodatek ${prague(a.createdAt)}`, { bold: true });
        w.text(a.text, { indent: 10 });
        w.text(signedText(diary.signatures.get(a.id)), { size: 9, color: GREY, indent: 10 });
      }
    }
    for (const a of diary.authority.filter((x) => x.date === date)) {
      w.text(`Záznam oprávněné osoby – ${a.role}: ${a.person}`, { bold: true });
      w.text(a.text, { indent: 10 });
      w.text(signedText(diary.signatures.get(a.id)), { size: 9, color: GREY, indent: 10 });
    }
  }

  // Přílohy: dvě fotky na stránku
  const images = await Promise.all(attachments.map((a) => pdf.embedJpg(a.bytes)));
  const slot = (A4[1] - 2 * MARGIN) / 2;
  images.forEach((image, i) => {
    if (i % 2 === 0) w.newPage();
    const top = A4[1] - MARGIN - (i % 2) * slot;
    const scale = Math.min(WIDTH / image.width, (slot - 30) / image.height);
    w.page.drawText(attachments[i].caption, { x: MARGIN, y: top - 12, size: 10, font: bold });
    w.page.drawImage(image, {
      x: MARGIN,
      y: top - 20 - image.height * scale,
      width: image.width * scale,
      height: image.height * scale,
    });
  });

  // Číslování stran
  const pages = pdf.getPages();
  pages.forEach((page, i) =>
    page.drawText(`${project.name} · strana ${i + 1} / ${pages.length}`, { x: MARGIN, y: 25, size: 8, font, color: GREY }),
  );

  return pdf.save();
}
