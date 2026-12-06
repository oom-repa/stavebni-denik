import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureDemoData } from "@/lib/demo-data";
import { formatDate } from "@/lib/diary";
import { dailyRecords, projects } from "@/lib/schema";

export default async function Home() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="space-y-5 py-8 text-center">
        <h1 className="text-3xl font-bold">Stavební deník do kapsy</h1>
        <p className="text-lg text-slate-600">
          Denní zápis z mobilu za 2 minuty: šablony, kopie včerejška, diktát a fotky. Uzavřené dny, dodatky a export do PDF.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/auth/sign-up" className="btn-primary">
            Začít zdarma
          </Link>
          <Link href="/auth/sign-in" className="btn">
            Přihlásit
          </Link>
        </div>
      </div>
    );
  }

  await ensureDemoData(user.id);
  const rows = await db()
    .select({
      id: projects.id,
      name: projects.name,
      location: projects.location,
      lastDate: sql<string | null>`max(${dailyRecords.date})::text`,
    })
    .from(projects)
    .leftJoin(dailyRecords, eq(dailyRecords.projectId, projects.id))
    .where(eq(projects.userId, user.id))
    .groupBy(projects.id)
    .orderBy(asc(projects.name));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Moje stavby</h1>
        <Link href="/stavby/nova" className="btn-primary">
          + Nová stavba
        </Link>
      </div>
      {rows.length === 0 && <p className="card text-slate-600">Zatím žádná stavba. Založte první a vyplňte identifikační list.</p>}
      <ul className="space-y-3">
        {rows.map((p) => (
          <li key={p.id}>
            <Link href={`/stavby/${p.id}`} className="card block hover:border-amber-400">
              <div className="text-lg font-semibold">{p.name}</div>
              <div className="text-slate-600">{p.location}</div>
              <div className="text-sm text-slate-500">
                {p.lastDate ? `Poslední zápis ${formatDate(p.lastDate)}` : "Bez zápisu"}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
