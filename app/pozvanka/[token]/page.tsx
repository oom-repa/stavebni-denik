import { eq } from "drizzle-orm";
import Link from "next/link";
import { acceptInvite } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { diaryType } from "@/lib/diary-types";
import { projectInvites, projects } from "@/lib/schema";

// Pozvánka odkazem (veřejná stránka): nepřihlášený se přihlásí nebo zaregistruje a vrátí se sem.
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = /^[0-9a-f-]{36}$/.test(token);
  const [row] = valid
    ? await db()
        .select({ invite: projectInvites, name: projects.name, diaryType: projects.diaryType })
        .from(projectInvites)
        .innerJoin(projects, eq(projects.id, projectInvites.projectId))
        .where(eq(projectInvites.id, token))
    : [];
  const user = await currentUser();

  if (!row || (row.invite.acceptedBy && row.invite.acceptedBy !== user?.id)) {
    return <p className="card">Pozvánka neplatí nebo už byla použita. Požádejte o novou.</p>;
  }
  const next = encodeURIComponent(`/pozvanka/${token}`);

  return (
    <div className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Pozvánka do deníku</h1>
      <p>
        {diaryType(row.diaryType).name} <b>{row.name}</b>, role <b>{row.invite.role}</b>. Uvidíte deník a budete zapisovat a
        podepisovat vlastní záznamy.
      </p>
      {user ? (
        <form action={acceptInvite.bind(null, token)}>
          <button className="btn-primary w-full">Přijmout jako {user.name || user.email}</button>
        </form>
      ) : (
        <div className="grid gap-2">
          <Link href={`/auth/sign-up?next=${next}`} className="btn-primary">
            Zaregistrovat se{row.invite.email ? ` (${row.invite.email})` : ""}
          </Link>
          <Link href={`/auth/sign-in?next=${next}`} className="btn">
            Už mám účet – přihlásit
          </Link>
        </div>
      )}
    </div>
  );
}
