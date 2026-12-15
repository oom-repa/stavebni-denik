import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { PaidInterestForm } from "@/components/paid-interest-form";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DIARY_TYPES } from "@/lib/diary-types";
import { paidInterest, projects } from "@/lib/schema";

// Test ochoty platit (fake door): stránka bez cen. Zobrazení i odeslaný zájem se ukládají do paid_interest.
export default async function PaidVersionPage({ searchParams }: { searchParams: Promise<{ zdroj?: string }> }) {
  const user = await currentUser();
  const source = ((await searchParams).zdroj ?? "primo").slice(0, 40);
  const [first] = user
    ? await db()
        .select({ diaryType: projects.diaryType })
        .from(projects)
        .where(eq(projects.userId, user.id))
        .orderBy(asc(projects.createdAt))
        .limit(1)
    : [];
  const od = decodeURIComponent((await cookies()).get("od")?.value ?? "").slice(0, 100) || null;
  await db()
    .insert(paidInterest)
    .values({ event: "zobrazeni", source, diaryType: first?.diaryType ?? null, userId: user?.id ?? null, email: user?.email ?? null, od });

  const types = [
    ...Object.values(DIARY_TYPES).map((t) => ({ id: t.id, name: t.name })),
    { id: "kniha-jizd", name: "Kniha jízd" },
    { id: "jiny", name: "Jiný deník" },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Placená verze</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="card space-y-2">
          <h2 className="text-lg font-semibold">Zdarma</h2>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            <li>jeden deník (stavba nebo provozovna)</li>
            <li>denní zápis, šablony, diktát a fotky</li>
            <li>uzavírání dnů, dodatky a export do PDF</li>
          </ul>
        </section>
        <section className="card space-y-2 border-amber-400">
          <h2 className="text-lg font-semibold">Placená verze</h2>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            <li>neomezený počet deníků</li>
            <li>pozvané osoby (dozor, kontrola) s vlastním účtem a podpisem záznamů</li>
            <li>další typy deníků podle oboru</li>
            <li>přednostní podpora</li>
          </ul>
          <p className="text-sm text-slate-500">Cenu teprve stanovujeme. Zájemcům ji pošleme jako prvním.</p>
        </section>
      </div>
      <PaidInterestForm source={source} email={user?.email ?? ""} types={types} defaultType={first?.diaryType ?? "stavebni"} />
    </div>
  );
}
