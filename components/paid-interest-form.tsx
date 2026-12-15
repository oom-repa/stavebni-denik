"use client";

import { useActionState } from "react";
import { registerPaidInterest } from "@/app/actions";

/** „Chci placenou verzi“ – jen uloží zájem (fake door), nic se neplatí. */
export function PaidInterestForm({
  source,
  email,
  types,
  defaultType,
}: {
  source: string;
  email: string;
  types: { id: string; name: string }[];
  defaultType: string;
}) {
  const [state, action, pending] = useActionState(registerPaidInterest, { done: false });
  if (state.done) {
    return (
      <p role="status" className="card border-green-400 bg-green-50 font-medium">
        Díky, zájem je zapsaný. Až bude placená verze připravená, ozveme se.
      </p>
    );
  }
  return (
    <form action={action} className="card space-y-3">
      <h2 className="text-lg font-semibold">Chci placenou verzi</h2>
      <input type="hidden" name="source" value={source} />
      <label className="block">
        <span className="label">O jaký deník máte zájem</span>
        <select name="diaryType" defaultValue={defaultType} className="input">
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">E-mail pro ozvání</span>
        <input name="email" type="email" defaultValue={email} className="input" />
      </label>
      <label className="block">
        <span className="label">Co by placená verze musela umět? (nepovinné)</span>
        <textarea name="note" rows={3} className="input" />
      </label>
      <button disabled={pending} className="btn-primary w-full">
        Chci placenou verzi
      </button>
    </form>
  );
}
