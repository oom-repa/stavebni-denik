# Stavební deník

Elektronický stavební deník pro stavbyvedoucí (zákon 283/2021 Sb., vyhláška 131/2024 Sb., příloha 12): denní zápis z mobilu za 2 minuty se šablonami, kopií včerejška, diktátem a fotkami; uzavírání dnů s dodatky, záznamy oprávněných osob, kalendář děr, hledání a export do PDF. Zadání: https://trello.com/c/3Lu84IM6

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, mobile-first PWA. Neon Postgres + Drizzle (jen query builder), Neon Auth (e-mail + heslo), Neon Object Storage (fotky, privátní bucket, presigned URL). Diktát přes Web Speech API prohlížeče (cs-CZ). PDF přes `pdf-lib` na serveru. Hosting Vercel (`fra1`).

## Struktura

- `app/page.tsx` – moje stavby; `app/stavby/nova`, `app/stavby/[id]/upravit` – identifikační list
- `app/stavby/[id]` – kalendář (nezapsané pracovní dny červeně), seznam dnů se stavem, hledání, export
- `app/stavby/[id]/den/[date]` – denní záznam: `components/record-editor.tsx` (koncept v localStorage, šablony, kopie včerejška, diktát), fotky, po uzavření jen dodatky
- `app/stavby/[id]/opravnene-osoby` – záznamy TDS, autorského dozoru, BOZP a stavebního úřadu
- `app/api/stavby/[id]/export` – PDF za období (`lib/pdf.ts`, písmo Liberation Sans v `fonts/`, licence OFL)
- `app/actions.ts` – server actions; každá ověří přihlášení a vlastníka stavby (`lib/data.ts` → `ownedProject`)
- `lib/diary.ts` – čistá logika (stavy dnů, data, předvyplnění), `lib/storage.ts` – Object Storage
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – fiktivní stavba s 5 dny pro `demo@stavebni-denik-demo.cz`

Vyzkoušení: na přihlašovací stránce jméno `demo` a heslo `demo` – server je přeloží na demo účet `demo@stavebni-denik-demo.cz` s fiktivními daty (`lib/demo-account.ts`), jeho heslo je v env `DEMO_PASSWORD`. Kdo ještě nemá žádnou stavbu, dostane po přihlášení ukázkovou stavbu s posledními 5 dny zápisů (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate
npm run dev                  # zaregistrujte demo@stavebni-denik-demo.cz, pak:
npm run db:seed
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, Node 22, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Záložní cesta: `Dockerfile` (migrace při startu). Postup krok za krokem: `PLAYBOOK.md` v `oom-repa/factory`.
