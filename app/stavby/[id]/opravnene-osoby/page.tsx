import Link from "next/link";
import { addAuthorityRecord } from "@/app/actions";
import { SignatureLine } from "@/components/signature-line";
import { getAuthorityRecords, getSignatures, projectAccess, signerName } from "@/lib/data";
import { formatDate, today } from "@/lib/diary";
import { diaryType } from "@/lib/diary-types";
import { authorityHash } from "@/lib/signature";

// Záznamy oprávněných osob (TDS, autorský dozor, BOZP, stavební úřad…). Pozvaná osoba zapisuje
// pod svým účtem a rolí, vlastník deníku může zapsat i za jinou osobu. Každý záznam se podepíše.
export default async function AuthorityPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, project, isOwner, role } = await projectAccess((await params).id);
  const records = await getAuthorityRecords(project.id);
  const signed = await getSignatures(records.map((r) => r.id));
  const type = diaryType(project.diaryType);

  return (
    <div className="space-y-4">
      <Link href={`/stavby/${project.id}`} className="text-slate-600">
        ← {project.name}
      </Link>
      <h1 className="text-2xl font-bold">Záznamy oprávněných osob</h1>

      <form action={addAuthorityRecord.bind(null, project.id)} className="card space-y-3">
        {isOwner ? (
          <p className="text-sm text-slate-600">
            Dozor a kontroly mohou zapisovat samy pod svým účtem –{" "}
            <Link href={`/stavby/${project.id}/lide`} className="underline">
              pozvěte je odkazem
            </Link>
            . Záznam zapsaný tady podepíšete vy jako {role}.
          </p>
        ) : (
          <p className="text-sm text-slate-600">
            Zapisujete jako <b>{signerName(user)}</b> ({role}). Záznam se uloží s vaším podpisem a už nepůjde změnit.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Datum</span>
            <input type="date" name="date" defaultValue={today()} required className="input" />
          </label>
          {isOwner ? (
            <label>
              <span className="label">Role</span>
              <select name="role" className="input">
                {type.authorityRoles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          ) : (
            <div>
              <span className="label">Role</span>
              <p className="input bg-slate-50">{role}</p>
            </div>
          )}
        </div>
        {isOwner && (
          <label className="block">
            <span className="label">Kdo (jméno)</span>
            <input name="person" required className="input" />
          </label>
        )}
        <label className="block">
          <span className="label">Text záznamu</span>
          <textarea name="text" required rows={4} className="input" />
        </label>
        <button className="btn-primary w-full">Zapsat a podepsat záznam</button>
      </form>

      <ul className="space-y-3">
        {records.map((r) => (
          <li key={r.id} className="card space-y-1">
            <p className="text-sm text-slate-500">
              {formatDate(r.date)} · {r.role}
            </p>
            <p className="font-semibold">{r.person}</p>
            <p className="whitespace-pre-wrap">{r.text}</p>
            <SignatureLine signature={signed.get(r.id)} expectedHash={authorityHash(r)} />
          </li>
        ))}
        {records.length === 0 && <li className="text-slate-500">Zatím žádné záznamy.</li>}
      </ul>
    </div>
  );
}
