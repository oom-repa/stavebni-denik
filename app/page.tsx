import Link from "next/link";
import { asc, eq, or, sql } from "drizzle-orm";
import { DemoLogin } from "@/components/demo-login";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureDemoData } from "@/lib/demo-data";
import { formatDate } from "@/lib/diary";
import { diaryType } from "@/lib/diary-types";
import { dailyRecords, projectMembers, projects } from "@/lib/schema";

export default async function Home() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="space-y-5 py-8 text-center">
        <h1 className="text-3xl font-bold">Stavební deník do kapsy</h1>
        <p className="text-lg text-slate-600">
          Denní zápis z mobilu za 2 minuty: šablony, kopie včerejška, diktát a fotky. Uzavřené dny, dodatky a export do PDF.
          Stavební deník i sanitační deník (HACCP) pro gastro provozy.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/auth/sign-up" className="btn-primary">
            Začít zdarma
          </Link>
          <Link href="/auth/sign-in" className="btn">
            Přihlásit
          </Link>
        </div>
        <div className="mx-auto max-w-md space-y-2 text-left">
          <h2 className="text-lg font-semibold">Vyzkoušet demo jedním klikem</h2>
          <DemoLogin />
          <p className="text-sm text-slate-500">
            <Link href="/o-demu" className="underline">
              O tomto demu
            </Link>{" "}
            – co funguje, co je simulované a jak demo předvést.
          </p>
        </div>
      </div>
    );
  }

  await ensureDemoData(user);
  const rows = await db()
    .select({
      id: projects.id,
      name: projects.name,
      location: projects.location,
      diaryType: projects.diaryType,
      lastDate: sql<string | null>`max(${dailyRecords.date})::text`,
      // Role pozvané osoby; u vlastních deníků null.
      memberRole: sql<string | null>`(SELECT ${projectMembers.role} FROM ${projectMembers}
        WHERE ${projectMembers.projectId} = ${projects.id} AND ${projectMembers.userId} = ${user.id})`,
    })
    .from(projects)
    .leftJoin(dailyRecords, eq(dailyRecords.projectId, projects.id))
    .where(
      or(
        eq(projects.userId, user.id),
        sql`EXISTS (SELECT 1 FROM ${projectMembers} WHERE ${projectMembers.projectId} = ${projects.id} AND ${projectMembers.userId} = ${user.id})`,
      ),
    )
    .groupBy(projects.id)
    .orderBy(asc(projects.name));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Moje deníky</h1>
        <Link href="/stavby/nova" className="btn-primary">
          + Nový deník
        </Link>
      </div>
      {rows.length === 0 && <p className="card text-slate-600">Zatím žádný deník. Založte první a vyplňte identifikační list.</p>}
      <ul className="space-y-3">
        {rows.map((p) => (
          <li key={p.id}>
            <Link href={`/stavby/${p.id}`} className="card block hover:border-amber-400">
              <div className="text-lg font-semibold">{p.name}</div>
              <div className="text-slate-600">{p.location}</div>
              <div className="text-sm text-slate-500">
                {diaryType(p.diaryType).name}
                {p.memberRole && <> · jste pozvaní jako {p.memberRole}</>}
              </div>
              <div className="text-sm text-slate-500">
                {p.lastDate ? `Poslední zápis ${formatDate(p.lastDate)}` : "Bez zápisu"}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > 0 && (
        <p className="card border-amber-300 bg-amber-50 text-slate-700">
          Zdarma je jeden deník. Víc deníků, pozvané osoby s vlastním účtem a další typy deníků budou v placené verzi.{" "}
          <Link href="/placena-verze?zdroj=prehled" prefetch={false} className="font-semibold text-amber-800 underline">
            Chci placenou verzi
          </Link>
        </p>
      )}
    </div>
  );
}
