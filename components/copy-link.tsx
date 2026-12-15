"use client";

import { useState } from "react";

/** Odkaz k zkopírování (pozvánka). */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={url} className="input text-sm" onFocus={(e) => e.currentTarget.select()} aria-label="Odkaz" />
      <button
        type="button"
        className="btn shrink-0"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        {copied ? "Zkopírováno" : "Kopírovat"}
      </button>
    </div>
  );
}
