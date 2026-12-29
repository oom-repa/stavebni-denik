# Stavební deník

**Běží na:** https://stavebni-denik-sandy.vercel.app

Elektronický stavební deník pro stavbyvedoucí (zákon 283/2021 Sb., vyhláška 131/2024 Sb., příloha 12): denní zápis z mobilu za 2 minuty se šablonami, kopií včerejška, diktátem a fotkami; uzavírání dnů s dodatky, záznamy oprávněných osob, kalendář děr, hledání a export do PDF.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, mobile-first PWA. Neon Postgres + Drizzle (jen query builder), Neon Auth (e-mail + heslo), Neon Object Storage (fotky, privátní bucket, presigned URL). Diktát přes Web Speech API prohlížeče (cs-CZ). PDF přes `pdf-lib` na serveru. Hosting Vercel (`fra1`).

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Stavební deník je povinný u staveb vyžadujících povolení a zapisuje se denně. Stavbyvedoucí ho vede ručně nebo ve složitých a drahých systémech.

### Pro koho
Stavbyvedoucí, který zapisuje z mobilu přímo na stavbě. Platit má firma; cena má být tak nízká, aby si ji stavbyvedoucí zaplatil i sám bez schvalování.

### Co má appka dělat
- Záměrně jednoduchý produkt: formuláře, výběry a volný text, ale výborné ovládání a spolehlivost.
- Stavby s identifikačním listem podle stavebního zákona (283/2021 Sb.) a vyhlášky o dokumentaci staveb (131/2024 Sb., příloha 12): stavba, stavebník, zhotovitel, stavbyvedoucí, projektant, dozory, koordinátor BOZP, povolení, převzetí staveniště.
- Denní záznam, jeden na den a stavbu: počasí a teploty, pracovníci podle profesí, provedené práce (s diktováním), dodávky materiálu, stroje, zkoušky a kontroly, mimořádné události, fotky.
- Koncept se ukládá v telefonu; výpadek signálu nesmí zápis zahodit.
- Šablony záznamu a tlačítko „zkopírovat včerejšek“.
- Uzavření dne: záznam už nejde měnit, lze přidat jen datovaný dodatek.
- Záznamy oprávněných osob (technický dozor, autorský dozor, koordinátor BOZP, stavební úřad); zapisují je pozvané osoby pod vlastním účtem a podepisují (prostý podpis: kdo, kdy, otisk obsahu).
- Přehled dnů se stavem, kalendář se zvýrazněnými nezapsanými pracovními dny, hledání v záznamech.
- Export deníku nebo období do tiskového PDF včetně identifikačního listu a fotek.

### Co záměrně není v rozsahu
- Kvalifikovaný elektronický podpis, dlouhodobá archivace podle zákona, AI kontrola nebo generování textu, plná práce offline, platby a tarify, sdílení mezi firmami, napojení na počasí.

### Hotovo, když
1. Založím stavbu s identifikačním listem a zapíšu den včetně diktování a tří fotek z mobilu.
2. Nový den předvyplním šablonou nebo kopií včerejška.
3. Uzavřený den nejde upravit, jen doplnit dodatkem.
4. Vyexportuju PDF deníku za měsíc včetně fotek a identifikačního listu.

### Kde je potenciál a co má prototyp ověřit
- Trh existuje díky zákonné povinnosti, ale je obsazený: konkurence má bezplatné verze, diktování, kvalifikovaný podpis i distribuci přes stavebniny.
- Bez kvalifikovaného podpisu není deník pro povinné stavby plnohodnotný. To je skutečná bariéra, ne formulář.
- Možná nika: svépomocní stavebníci a drobní řemeslníci bez povinnosti podpisu, jednoduchá appka za nízkou roční cenu.
- Širší myšlenka: první z řady povinných deníků (kniha jízd, BOZP a další), kde zavedený nástroj není.
- Ověřit: zvládne stavbyvedoucí zápis za dvě minuty? Obstojí export při kontrole? Je v ovládání konkurence díra, která stojí za stavbu?

### Rizika a hranice
- Výpadek nebo ztráta dat je u deníku velký problém; spolehlivost a zálohy mají přednost před funkcemi.
- Předpisy se mění (přechodné období pro starou vyhlášku trvá do poloviny roku 2027), údržba je průběžná.
- Provoz musí být levný, bez těžkých závislostí a placených služeb.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Struktura

- `lib/diary-types.ts` – typy deníků: stavební a sanitační (HACCP). Typ se vybírá při zakládání (`app/stavby/nova?typ=…`) a řídí pole identifikačního listu, denního záznamu i PDF; data jdou do stejných sloupců (`projects.diary_type`). Další typ = další položka, bez změny databáze.
- `app/placena-verze` – test ochoty platit (fake door, bez cen): co je zdarma a co v placené verzi, formulář „Chci placenou verzi“. Zobrazení stránky i odeslaný zájem (typ deníku, e-mail, poznámka, odkud přišel) se ukládají do tabulky `paid_interest`; odkazy z hlavičky a z přehledu deníků.
- `app/page.tsx` – moje deníky; `app/stavby/nova`, `app/stavby/[id]/upravit` – identifikační list
- `app/stavby/[id]` – kalendář (nezapsané pracovní dny červeně), seznam dnů se stavem, hledání, export
- `app/stavby/[id]/den/[date]` – denní záznam: `components/record-editor.tsx` (koncept v localStorage, šablony, kopie včerejška, diktát), fotky, po uzavření jen dodatky
- `app/stavby/[id]/opravnene-osoby` – záznamy TDS, autorského dozoru, BOZP a stavebního úřadu; pozvaná osoba zapisuje pod svým účtem a rolí, vlastník deníku může zapsat i za jiného
- `app/stavby/[id]/lide` + `app/pozvanka/[token]` – více osob v deníku: vlastník vytvoří pozvánku odkazem s rolí (a e-mailem, který tím smí projít registrací i mimo `ALLOWED_EMAILS`), pozvaný ji po přihlášení přijme (`project_members`). Pozvaný deník vidí a exportuje, zapisuje jen vlastní záznamy oprávněných osob. Přístup hlídá `projectAccess()` / `ownedProject()` v `lib/data.ts`.
- Podpisy (`lib/signature.ts`, tabulka `signatures`): uzavření dne, dodatek i záznam oprávněné osoby = prostý elektronický podpis – účet, role, čas a otisk obsahu SHA-256 z kanonického JSON. U záznamu se ukazuje, kdo a kdy podepsal a jestli obsah pořád odpovídá otisku; totéž je v PDF. Pro kvalifikovaný podpis je připravený sloupec `signatures.qualified_signature` (`method`), zatím se nepoužívá.
- `app/api/stavby/[id]/export` – PDF za období (`lib/pdf.ts`, písmo Liberation Sans v `fonts/`, licence OFL)
- `app/actions.ts` – server actions; každá ověří přihlášení a přístup k deníku (`lib/data.ts` → `ownedProject` pro vlastníka, `projectAccess` i pro pozvané)
- `lib/diary.ts` – čistá logika (stavy dnů, data, předvyplnění), `lib/storage.ts` – Object Storage
- Zpětná vazba: tlačítko „Zpětná vazba“ v hlavičce každé stránky (`components/feedback.tsx`; typ, text s diktováním, „Kdo jste“) a otázky ve správnou chvíli – po uzavření dne (první tři uzavřené dny v prohlížeči, s měřenou dobou zápisu otevření → uzavření, uloženou v `daily_records.entry_seconds`) a po prvním exportu PDF. `app/api/feedback` uloží hlášení do tabulky `feedback` (odpověď po uzavření dne s vazbou na den; doba zápisu a hodnocení se pak ukazují u uzavřeného dne) a s env `FEEDBACK_GITHUB_TOKEN` založí issue v `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `stavebni-denik`. Přikládá se stránka, verze, prohlížeč, okno, poslední chyba z konzole, účet a role a `?od=jmeno` (cookie); obsah deníku nikdy (`lib/feedback.ts`).
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu)
- Přegenerování dema: tlačítko „Přegenerovat demo data“ na stránce O tomto demu → `POST /api/demo/regenerate`: smaže všechna data demo účtů (deníky, členství, šablony, fotky i v úložišti), založí chybějící demo účty všech rolí a nahraje výchozí sadu s daty relativně k dnešku (`ensureDemoSet({ reset: true })` v `lib/demo-data.ts`). Skutečné účty a zpětné vazby se nemění. Automatické testy (`tests/`) databázi nepoužívají, takže v demu nic nezanechají.

Vyzkoušení: na přihlašovací stránce (i na úvodní) tlačítka „Vyzkoušet jako …“ – jedno kliknutí přihlásí do dema za danou roli: **stavbyvedoucí Karel** (vede stavební deník), **technický dozor Jana** (pozvaná do Karlova deníku, zapisuje a podepisuje vlastní záznamy) a **provozní Lucie** (sanitační deník HACCP). Ručně: demo jméno `karel` / `jana` / `lucie` (nebo `demo` = Karel) a heslo `demo`. Seznam účtů je v `lib/demo-accounts.ts`; server (`app/api/auth/[...path]`) demo jméno přeloží na e-mail účtu a heslo odvozené z `DATABASE_URL` (`lib/demo-account.ts`, stejné na produkci i preview, nic se nenastavuje). Chybějící demo účty všech rolí při prvním demo přihlášení sám založí v Neon Auth (`lib/demo-auth.ts`) a po přihlášení doplní sdílená demo data s daty relativně k dnešku (`lib/demo-data.ts`). Kdo není demo účet a nemá žádný deník, dostane po přihlášení vlastní ukázkovou stavbu.

## Demo

Stránka „O tomto demu“ (`/o-demu`, odkaz z přihlašovací stránky, úvodní stránky i z hlavičky) – stejný text:

**K čemu aplikace slouží.** Elektronický deník pro denní zápis z mobilu. Stavbyvedoucí v něm vede stavební deník, provozovna sanitační deník (HACCP). Zápis má trvat do dvou minut, uzavřený den je podepsaný a už se nemění a celý deník jde vytisknout do PDF pro kontrolu. Všechna data v demu jsou vymyšlená.

**Role v demu** (přihlášení jedním klikem „Vyzkoušet jako …“, ručně jméno a heslo `demo`):
- stavbyvedoucí Karel (`karel`) – rodinný dům se zápisy za poslední dny: zapíše a uzavře den, pozve dozor a stáhne PDF.
- technický dozor Jana (`jana`) – Karlův deník jen ke čtení a vlastní záznamy dozoru, které podepisuje svým účtem.
- provozní Lucie (`lucie`) – sanitační deník (HACCP) bistra: druhý typ deníku se stejným ovládáním.

**Co je plně funkční:** denní zápis z mobilu (počasí a teploty, pracovníci, texty, fotky se nahrávají doopravdy); rozepsaný den se průběžně ukládá v telefonu; šablony a „Zkopírovat včerejšek“, diktování hlasem; uzavření dne = podpis (kdo, kdy, otisk obsahu), pak jen dodatky; pozvání dozoru odkazem a jeho vlastní podepsané záznamy; kalendář s nezapsanými dny, hledání; export do PDF s identifikačním listem, podpisy a fotkami; dva typy deníku; Zpětná vazba a formulář „Chci placenou verzi“.

**Co je simulované nebo chybí:** podpis je prostý, ne kvalifikovaný (pro povinné stavby zatím nestačí); pozvánka se neposílá e-mailem, odkaz se kopíruje ručně; placená verze neexistuje, stránka bez cen jen zapíše zájem; počasí se nenačítá automaticky; offline se uloží jen rozepsaný den; zákonná archivace chybí.

**Ukázka za pět minut:**
1. „Vyzkoušet jako stavbyvedoucí Karel“ → Rodinný dům Lipová: v kalendáři zapsané, uzavřené a červeně nezapsané dny.
2. „Zapsat dnešek“: zkopírovat včerejšek nebo šablona Zdění, jednu větu nadiktovat, přidat fotku, uzavřít den – objeví se podpis s otiskem.
3. Na stránce stavby stáhnout PDF: identifikační list, dny s podpisy, záznamy dozoru, fotky v přílohách.
4. Odhlásit, „Vyzkoušet jako technický dozor Jana“: deník jen ke čtení, vlastní záznam dozoru podepsaný jejím účtem.
5. „Vyzkoušet jako provozní Lucie“: sanitační deník bistra, stejné ovládání, jiná pole (teploty lednice a mrazáku, kritické body).

Po ukázce tlačítko **Přegenerovat demo data** na stránce O tomto demu vrátí demo do výchozího stavu.

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate
npm run dev                  # demo účty a data vzniknou samy po kliknutí na „Vyzkoušet jako …“
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, Node 22, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Záložní cesta: `Dockerfile` (migrace při startu). Postup krok za krokem: `PLAYBOOK.md` v `oom-repa/factory`.
