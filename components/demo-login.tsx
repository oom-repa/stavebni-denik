"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_LOGIN_PASSWORD } from "@/lib/demo-accounts";

/** Jedno kliknutí = přihlášení do dema za danou roli (server demo jméno přeloží na účet a účet případně založí). */
export function DemoLogin() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(login: string) {
    setPending(login);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_LOGIN_PASSWORD });
      if (error) throw error;
      window.location.replace("/");
    } catch {
      setError("Přihlášení do dema se nepovedlo, zkuste to prosím znovu.");
      setPending(null);
    }
  }

  return (
    <section className="space-y-2" aria-label="Vyzkoušet demo">
      {DEMO_ACCOUNTS.map((a) => (
        <button
          key={a.login}
          type="button"
          disabled={pending !== null}
          onClick={() => signIn(a.login)}
          className="card block w-full text-left hover:border-amber-400 disabled:opacity-60"
        >
          <span className="block font-semibold text-amber-800">
            {pending === a.login ? "Přihlašuji…" : `Vyzkoušet jako ${a.label} →`}
          </span>
          <span className="block text-sm text-slate-600">{a.sees}</span>
        </button>
      ))}
      {error && <p className="text-red-600">{error}</p>}
    </section>
  );
}
