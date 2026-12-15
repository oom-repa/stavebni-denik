import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { resolveDemoLogin } from "@/lib/demo-account";
import { hasOpenInvite } from "@/lib/invites";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  // Registrace jen pro e-maily z env ALLOWED_EMAILS a pozvané do deníku; přihlášení existujících účtů beze změny.
  const { path } = await context.params;
  if (path.join("/").endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const email = String(body.email ?? "");
    if (!isEmailAllowed(email, process.env.ALLOWED_EMAILS) && !(await hasOpenInvite(email))) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  // Přihlášení „demo“ / „demo“ přeložíme na demo účet; jeho heslo je jen v env DEMO_PASSWORD.
  if (path.join("/").endsWith("sign-in/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DEMO_PASSWORD);
    if (login.email !== body.email) {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const demoRequest = new Request(request.url, { method: "POST", headers, body: JSON.stringify({ ...body, ...login }) });
      return auth().handler().POST(demoRequest, context);
    }
  }
  return auth().handler().POST(request, context);
}
