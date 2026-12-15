import { diaryForExport, projectAccess } from "@/lib/data";
import { isDate, monthDays, today } from "@/lib/diary";
import { buildDiaryPdf } from "@/lib/pdf";
import { readObject } from "@/lib/storage";

// Dlouhý deník s fotkami může trvat; limit funkce na Vercelu je 300 s.
export const maxDuration = 300;

/** GET /api/stavby/:id/export?od=YYYY-MM-DD&do=YYYY-MM-DD → PDF deníku za období. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { project } = await projectAccess((await params).id);
  const url = new URL(request.url);
  const month = monthDays(today().slice(0, 7));
  const from = isDate(url.searchParams.get("od") ?? "") ? url.searchParams.get("od")! : month[0];
  const to = isDate(url.searchParams.get("do") ?? "") ? url.searchParams.get("do")! : month[month.length - 1];

  const diary = await diaryForExport(project.id, from, to);
  const pdf = await buildDiaryPdf(project, from, to, diary, readObject);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${project.diaryType}-denik-${from}-${to}.pdf"`,
    },
  });
}
