import Link from "next/link";
import { createProject } from "@/app/actions";
import { ProjectForm } from "@/components/project-form";
import { DIARY_TYPES, diaryType } from "@/lib/diary-types";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ typ?: string }> }) {
  const type = diaryType((await searchParams).typ);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Nový deník</h1>
      <fieldset className="space-y-2">
        <legend className="label">Typ deníku</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.values(DIARY_TYPES).map((t) => (
            <Link
              key={t.id}
              href={`/stavby/nova?typ=${t.id}`}
              replace
              aria-current={t.id === type.id ? "true" : undefined}
              className={`card block ${t.id === type.id ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400" : "hover:border-amber-400"}`}
            >
              <span className="font-semibold">{t.name}</span>
              <span className="block text-sm text-slate-600">{t.description}</span>
            </Link>
          ))}
        </div>
      </fieldset>
      <h2 className="text-lg font-semibold">{type.unit.identification}</h2>
      <ProjectForm action={createProject} type={type} submit="Založit deník" />
    </div>
  );
}
