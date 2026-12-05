import type { Project } from "@/lib/data";
import { PROJECT_FIELDS } from "@/lib/project-fields";

/** Identifikační list stavby – formulář pro založení i úpravu. */
export function ProjectForm({ action, project, submit }: { action: (form: FormData) => Promise<void>; project?: Project; submit: string }) {
  return (
    <form action={action} className="card space-y-3">
      {PROJECT_FIELDS.map((f) => (
        <label key={f.key} className="block">
          <span className="label">{f.label}</span>
          <input
            name={f.key}
            type={f.type}
            defaultValue={project?.[f.key] ?? ""}
            required={f.key === "name"}
            className="input"
          />
        </label>
      ))}
      <button className="btn-primary w-full">{submit}</button>
    </form>
  );
}
