import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Bez přihlášení: úvodní stránka a health (přihlašovací stránky a /api/auth jsou veřejné samy).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/api/health", "/manifest.webmanifest", "/api/neon-auth-webhook"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
