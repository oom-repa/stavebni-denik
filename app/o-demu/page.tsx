import type { Metadata } from "next";
import Link from "next/link";
import { RegenerateDemo } from "@/components/regenerate-demo";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

export const metadata: Metadata = { title: "O tomto demu – Stavební deník" };

// Popis dema pro člověka, který ho nestavěl: co funguje, co je simulované, jak ho předvést.
// Stejný text je v README (sekce „Demo“).

const WORKS = [
  "denní zápis z mobilu: počasí a teploty, pracovníci, texty, fotky (nahrávají se doopravdy)",
  "rozepsaný den se průběžně ukládá v telefonu, výpadek signálu ho nezahodí",
  "šablony a „Zkopírovat včerejšek“, diktování hlasem (Chrome, Edge, Safari, česky)",
  "uzavření dne = podpis (kdo, kdy, otisk obsahu); uzavřený den už nejde změnit, jen doplnit dodatkem",
  "pozvání dozoru odkazem; pozvaný zapisuje a podepisuje vlastní záznamy ze svého účtu",
  "kalendář s červeně označenými nezapsanými pracovními dny, hledání v záznamech",
  "export deníku za období do PDF včetně identifikačního listu, podpisů a fotek",
  "dva typy deníku – stavební a sanitační (HACCP) – na stejném základu",
  "tlačítko Zpětná vazba a formulář „Chci placenou verzi“ (zájem se ukládá)",
];

const SIMULATED = [
  "podpis je prostý (přihlášený účet, čas a otisk obsahu), ne kvalifikovaný elektronický podpis – pro stavby s povinným deníkem zatím nestačí",
  "pozvánku appka neposílá e-mailem – odkaz se zkopíruje a pošle ručně",
  "placená verze neexistuje: stránka Placená verze nemá ceny a jen zapíše zájem",
  "počasí se nenačítá automaticky, vybírá se ručně",
  "bez signálu se uloží jen rozepsaný den, ne celá appka; zákonná dlouhodobá archivace chybí",
];

const STEPS = [
  "Klikněte na „Vyzkoušet jako stavbyvedoucí Karel“ a otevřete Rodinný dům Lipová: v kalendáři jsou zapsané, uzavřené a červeně nezapsané dny.",
  "„Zapsat dnešek“: zkopírujte včerejšek nebo použijte šablonu Zdění, jednu větu nadiktujte, přidejte fotku a uzavřete den – u dne se objeví podpis s otiskem.",
  "Dole na stránce stavby stáhněte PDF: identifikační list, dny s podpisy, záznamy dozoru a fotky v přílohách.",
  "Odhlaste se a zvolte „Vyzkoušet jako technický dozor Jana“: Karlův deník vidí jen ke čtení a zapíše vlastní záznam dozoru, podepsaný jejím účtem.",
  "Zvolte „Vyzkoušet jako provozní Lucie“: sanitační deník bistra má stejné ovládání, ale jiná pole (teploty lednice a mrazáku, kritické body).",
];

export default async function AboutDemoPage({ searchParams }: { searchParams: Promise<{ obnoveno?: string }> }) {
  const user = await currentUser().catch(() => null);
  const regenerated = (await searchParams).obnoveno === "1";
  return (
    <article className="space-y-5">
      <h1 className="text-2xl font-bold">O tomto demu</h1>
      {regenerated && (
        <p role="status" className="card border-green-400 bg-green-50 font-medium">
          Demo data jsou přegenerovaná do výchozího stavu.
        </p>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">K čemu aplikace slouží</h2>
        <p>
          Elektronický deník pro denní zápis z mobilu. Stavbyvedoucí v něm vede stavební deník, provozovna sanitační deník
          (HACCP). Zápis má trvat do dvou minut, uzavřený den je podepsaný a už se nemění a celý deník jde vytisknout do PDF
          pro kontrolu.
        </p>
        <p className="text-slate-600">Všechna data v demu jsou vymyšlená.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Role v demu</h2>
        <ul className="space-y-2">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.login} className="card">
              <b>{a.label}</b> <span className="text-slate-500">(přihlášení {a.login} / demo)</span>
              <p className="text-slate-600">{a.sees}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Co je plně funkční</h2>
        <ul className="list-disc space-y-1 pl-5">
          {WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Co je simulované nebo zatím chybí</h2>
        <ul className="list-disc space-y-1 pl-5">
          {SIMULATED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ukázka za pět minut</h2>
        <ol className="list-decimal space-y-1 pl-5">
          {STEPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <Link href="/auth/sign-in" className="btn-primary w-full">
          Přejít na přihlášení do dema
        </Link>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-semibold">Po ukázce</h2>
        <p className="text-slate-600">
          Smaže všechno, co se v demu zapsalo, a nahraje výchozí ukázku pro všechny role s daty k dnešku.
        </p>
        {user ? (
          <RegenerateDemo />
        ) : (
          <p>
            <Link href="/auth/sign-in" className="underline">
              Přihlaste se
            </Link>{" "}
            (stačí demo účet) a tlačítko se tu objeví.
          </p>
        )}
      </section>
    </article>
  );
}
