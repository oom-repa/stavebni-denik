"use client";

import { useState } from "react";
import { DictateButton } from "@/components/dictate-button";
import { appendText } from "@/lib/diary";

/** Datovaný dodatek k uzavřenému dni. */
export function AddendumForm({ action }: { action: (form: FormData) => Promise<void> }) {
  const [text, setText] = useState("");
  return (
    <form
      action={async (form) => {
        await action(form);
        setText("");
      }}
      className="space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Přidat dodatek</h3>
        <DictateButton onText={(t) => setText((current) => appendText(current, t))} />
      </div>
      <textarea name="text" value={text} onChange={(e) => setText(e.target.value)} required rows={3} className="input" />
      <button className="btn-dark w-full">Přidat dodatek</button>
    </form>
  );
}
