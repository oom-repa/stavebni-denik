import type { Project } from "@/lib/data";
import type { DiaryType } from "@/lib/diary-types";

/** Identifikační list deníku (pole podle typu deníku) – formulář pro založení i úpravu. */
export function ProjectForm({
  action,
  project,
  type,
  submit,
}: {
  action: (form: FormData) => Promise<void>;
  project?: Project;
  type: DiaryType;
  submit: string;
}) {
  return (
    <form action={action} className="card space-y-3">
      <input type="hidden" name="diaryType" value={type.id} />
      {type.projectFields.map((f) => (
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
