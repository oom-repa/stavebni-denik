"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoLogin } from "@/components/demo-login";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

/** Kam po přihlášení: ?next=/cesta (jen cesty v appce, např. pozvánka), jinak úvod. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace(nextPath());
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto mt-8 flex max-w-sm flex-col gap-6 px-4">
    {mode === "sign-in" && (
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Vyzkoušet demo</h1>
        <DemoLogin />
        <p className="text-sm text-slate-500">
          <Link href="/o-demu" className="underline">
            O tomto demu
          </Link>{" "}
          – co v demu funguje a jak ho předvést.
        </p>
      </div>
    )}
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h2>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {/* Při přihlášení type="text", aby prošlo i jméno „demo“ (na demo účet ho přeloží server). */}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoCapitalize="none"
        placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
        aria-label={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
        minLength={mode === "sign-up" ? 8 : undefined}
        required
        className="input"
      />
      {mode === "sign-in" && (
        <p className="text-sm text-slate-500">
          Demo jména: {DEMO_ACCOUNTS.map((a) => a.login).join(", ")} – heslo demo.
        </p>
      )}
      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-slate-500">
          Už mám účet
        </Link>
      ) : (
        <Link href="/auth/sign-up" className="text-sm text-slate-500">
          Nemám účet – registrace
        </Link>
      )}
    </form>
    </div>
  );
}
