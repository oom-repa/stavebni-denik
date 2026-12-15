import Link from "next/link";
import { headers } from "next/headers";
import { createInvite } from "@/app/actions";
import { CopyLink } from "@/components/copy-link";
import { getMembers, getOpenInvites, projectAccess } from "@/lib/data";
import { diaryType } from "@/lib/diary-types";

// Lidé v deníku: vlastník a pozvané osoby; vlastník zve další odkazem.
export default async function PeoplePage({ params }: { params: Promise<{ id: string }> }) {
  const { project, isOwner } = await projectAccess((await params).id);
  const type = diaryType(project.diaryType);
  const [members, invites] = await Promise.all([getMembers(project.id), isOwner ? getOpenInvites(project.id) : []]);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <div className="space-y-4">
      <Link href={`/stavby/${project.id}`} className="text-slate-600">
        ← {project.name}
      </Link>
      <h1 className="text-2xl font-bold">Lidé v deníku</h1>

      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <li className="px-4 py-3">
          <b>{project.siteManager || "Vlastník deníku"}</b> <span className="text-slate-500">· {type.ownerRole}, vede deník</span>
        </li>
        {members.map((m) => (
          <li key={m.userId} className="px-4 py-3">
            <b>{m.userName || m.userEmail}</b> <span className="text-slate-500">· {m.role}</span>
          </li>
        ))}
      </ul>

      {isOwner && (
        <>
          <form action={createInvite.bind(null, project.id)} className="card space-y-3">
            <h2 className="text-lg font-semibold">Pozvat osobu</h2>
            <p className="text-sm text-slate-600">
              Pozvaný deník uvidí a bude zapisovat vlastní záznamy pod svým účtem. Odkaz mu pošlete sami (e-mailem, zprávou).
            </p>
            <label className="block">
              <span className="label">Role</span>
              <select name="role" className="input">
                {type.authorityRoles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">E-mail pozvaného (povolí mu registraci)</span>
              <input name="email" type="email" className="input" />
            </label>
            <button className="btn-primary w-full">Vytvořit odkaz s pozvánkou</button>
          </form>

          {invites.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Nepřijaté pozvánky</h2>
              {invites.map((i) => (
                <div key={i.id} className="card space-y-2">
                  <p>
                    <b>{i.role}</b> {i.email && <span className="text-slate-500">· {i.email}</span>}
                  </p>
                  <CopyLink url={`${origin}/pozvanka/${i.id}`} />
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
