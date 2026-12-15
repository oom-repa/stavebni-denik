"use client";

import { useState } from "react";

/** Tlačítko „Přegenerovat demo data“ s potvrzením (POST /api/demo/regenerate). */
export function RegenerateDemo() {
  const [pending, setPending] = useState(false);
  return (
    <form
      action="/api/demo/regenerate"
      method="post"
      onSubmit={(e) => {
        if (!window.confirm("Smazat všechna demo data (i to, co jste v demu zapsali) a nahrát výchozí ukázku?")) {
          e.preventDefault();
          return;
        }
        setPending(true);
      }}
    >
      <button disabled={pending} className="btn-dark w-full">
        {pending ? "Přegenerovávám…" : "🔄 Přegenerovat demo data"}
      </button>
    </form>
  );
}
