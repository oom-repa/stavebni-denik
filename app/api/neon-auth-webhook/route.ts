import { isEmailAllowed } from "@/lib/allowed-emails";
import { hasOpenInvite } from "@/lib/invites";
import { verifyWebhook } from "@/lib/neon-auth-webhook";

// Blokující webhook Neon Auth (user.before_create): skutečná kontrola ALLOWED_EMAILS (a pozvánek do deníku),
// protože Neon Auth má veřejnou adresu a kontrolu v app/api/auth jde obejít.
export async function POST(request: Request) {
  const rawBody = await request.text();
  let event;
  try {
    event = await verifyWebhook(rawBody, request.headers);
  } catch (error) {
    console.error("neon-auth-webhook:", error);
    return Response.json({ error: "Neplatný podpis" }, { status: 401 });
  }

  if (event.event_type !== "user.before_create") return Response.json({});

  const email = String(event.user?.email ?? "");
  if (isEmailAllowed(email, process.env.ALLOWED_EMAILS) || (await hasOpenInvite(email))) {
    return Response.json({ allowed: true });
  }
  return Response.json({
    allowed: false,
    error_message: "Registrace je jen pro pozvané",
    error_code: "NOT_INVITED",
  });
}
