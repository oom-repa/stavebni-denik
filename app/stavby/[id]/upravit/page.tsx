import Link from "next/link";
import { updateProject } from "@/app/actions";
import { ProjectForm } from "@/components/project-form";
import { ownedProject } from "@/lib/data";
import { diaryType } from "@/lib/diary-types";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { project } = await ownedProject((await params).id);
  const type = diaryType(project.diaryType);
  return (
    <div className="space-y-4">
      <Link href={`/stavby/${project.id}`} className="text-slate-600">
        ← {project.name}
      </Link>
      <h1 className="text-2xl font-bold">{type.unit.identification}</h1>
      <p className="text-slate-600">{type.name}</p>
      <ProjectForm action={updateProject.bind(null, project.id)} project={project} type={type} submit="Uložit" />
    </div>
  );
}
