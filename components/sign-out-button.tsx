"use client";

import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  async function signOut() {
    await authClient.signOut();
    window.location.replace("/"); // plné načtení zahodí stav přihlášeného uživatele
  }
  return (
    <button onClick={signOut} className="hover:text-white">
      Odhlásit
    </button>
  );
}
