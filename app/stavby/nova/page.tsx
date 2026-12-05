import { createProject } from "@/app/actions";
import { ProjectForm } from "@/components/project-form";

export default function NewProjectPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Nová stavba – identifikační list</h1>
      <ProjectForm action={createProject} submit="Založit stavbu" />
    </div>
  );
}
