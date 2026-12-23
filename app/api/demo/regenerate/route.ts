import { currentUser } from "@/lib/auth";
import { ensureDemoAccounts } from "@/lib/demo-auth";
import { ensureDemoSet } from "@/lib/demo-data";
import { deleteObjects } from "@/lib/storage";

/**
 * „Přegenerovat demo data“ (tlačítko na stránce O tomto demu): smaže všechna data demo účtů,
 * založí chybějící demo účty všech rolí a nahraje výchozí sadu s daty relativně k dnešku.
 * Jen po přihlášení (stačí demo účet), ať ho nikdo nespouští opakovaně zvenku. Týká se jen demo účtů (lib/demo-accounts.ts); skutečné účty a zpětná vazba zůstávají.
 */
export async function POST(request: Request) {
  if (!(await currentUser())) return Response.redirect(new URL("/auth/sign-in", request.url), 303);
  await ensureDemoAccounts(request);
  const removedPhotos = await ensureDemoSet({ reset: true });
  if (removedPhotos.length) await deleteObjects(removedPhotos);
  return Response.redirect(new URL("/o-demu?obnoveno=1", request.url), 303);
}
