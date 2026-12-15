import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { resolveDemoLogin } from "@/lib/demo-account";
import { authPost, ensureDemoAccounts } from "@/lib/demo-auth";
import { hasOpenInvite } from "@/lib/invites";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  // Registrace jen pro e-maily z env ALLOWED_EMAILS a pozvané do deníku; přihlášení existujících účtů beze změny.
  if (path.join("/").endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const email = String(body.email ?? "");
    if (!isEmailAllowed(email, process.env.ALLOWED_EMAILS) && !(await hasOpenInvite(email))) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  // Demo přihlášení (demo jméno + „demo“): chybějící demo účty založíme a přihlásíme skutečným heslem účtu.
  if (path.join("/").endsWith("sign-in/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const demo = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DATABASE_URL);
    if (demo) {
      await ensureDemoAccounts(request);
      return authPost(request, "sign-in/email", { ...body, email: demo.email, password: demo.password }, true);
    }
  }
  return auth().handler().POST(request, context);
}
