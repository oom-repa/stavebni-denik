import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Bez přihlášení: úvodní stránka, health, zpětná vazba, placená verze, pozvánky, O tomto demu a jeho přegenerování (přihlašovací stránky a /api/auth jsou veřejné samy).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/api/health", "/manifest.webmanifest", "/api/neon-auth-webhook", "/api/feedback", "/placena-verze", "/pozvanka", "/o-demu", "/api/demo"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
