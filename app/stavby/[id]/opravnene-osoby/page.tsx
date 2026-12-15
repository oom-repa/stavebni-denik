import Link from "next/link";
import { addAuthorityRecord } from "@/app/actions";
import { getAuthorityRecords, ownedProject } from "@/lib/data";
import { formatDate, today } from "@/lib/diary";
import { diaryType } from "@/lib/diary-types";

// Záznamy oprávněných osob (TDS, autorský dozor, BOZP, stavební úřad) zapisuje stavbyvedoucí.
export default async function AuthorityPage({ params }: { params: Promise<{ id: string }> }) {
  const { project } = await ownedProject((await params).id);
  const records = await getAuthorityRecords(project.id);

  return (
    <div className="space-y-4">
      <Link href={`/stavby/${project.id}`} className="text-slate-600">
        ← {project.name}
      </Link>
      <h1 className="text-2xl font-bold">Záznamy oprávněných osob</h1>

      <form action={addAuthorityRecord.bind(null, project.id)} className="card space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Datum</span>
            <input type="date" name="date" defaultValue={today()} required className="input" />
          </label>
          <label>
            <span className="label">Role</span>
            <select name="role" className="input">
              {diaryType(project.diaryType).authorityRoles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="label">Kdo (jméno)</span>
          <input name="person" required className="input" />
        </label>
        <label className="block">
          <span className="label">Text záznamu</span>
          <textarea name="text" required rows={4} className="input" />
        </label>
        <button className="btn-primary w-full">Zapsat záznam</button>
      </form>

      <ul className="space-y-3">
        {records.map((r) => (
          <li key={r.id} className="card">
            <p className="text-sm text-slate-500">
              {formatDate(r.date)} · {r.role}
            </p>
            <p className="font-semibold">{r.person}</p>
            <p className="whitespace-pre-wrap">{r.text}</p>
          </li>
        ))}
        {records.length === 0 && <li className="text-slate-500">Zatím žádné záznamy.</li>}
      </ul>
    </div>
  );
}
