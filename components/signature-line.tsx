import type { Signature } from "@/lib/data";
import { shortHash } from "@/lib/signature";

const prague = (d: Date) => d.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" });

/** Kdo a kdy záznam podepsal a otisk obsahu; s `expectedHash` ověří, že obsah od podpisu nezměnil. */
export function SignatureLine({ signature, expectedHash }: { signature?: Signature; expectedHash?: string }) {
  if (!signature) return <p className="text-sm text-slate-500">Bez podpisu (zapsáno před zavedením podpisů).</p>;
  const verified = expectedHash === undefined ? null : expectedHash === signature.contentHash;
  return (
    <p data-testid="signature" className="text-sm text-slate-600">
      ✍️ Podepsal(a) <b>{signature.signerName}</b> ({signature.signerRole}), {prague(signature.signedAt)} · otisk{" "}
      <code className="text-xs">{shortHash(signature.contentHash)}</code>
      {verified === true && <span className="text-green-700"> ✓ obsah odpovídá podpisu</span>}
      {verified === false && <span className="font-semibold text-red-700"> ⚠️ obsah se od podpisu změnil</span>}
    </p>
  );
}
