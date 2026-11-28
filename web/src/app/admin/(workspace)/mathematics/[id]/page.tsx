import { notFound } from "next/navigation";
import { colomboDate } from "@/lib/quiz/date";
import { saveMath } from "@/features/admin/actions";
import { adminRead, readGrade, setId, type MathEditorData } from "@/features/admin/data";
import { ActionForm } from "@/features/admin/form";
import { QuestionEditor } from "@/features/admin/question-editor";
import { Badge, dateLabel, Header, type Filters } from "@/features/admin/ui";

export default async function MathSetPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Filters> }) {
  const { id } = await params;
  const match = setId.exec(id);
  const grade = readGrade(match?.[1]);
  if (!match || !grade) notFound();
  const set = await adminRead<MathEditorData | null>("admin_math_editor", { p_id: id });
  const saved = (await searchParams).saved === "1";
  return (
    <>
      <Header title={`Grade ${grade} · Day ${match[2]}`} back={{ href: "/admin/mathematics", label: "Daily Mathematics" }}
        action={<Badge tone={set?.date ? "green" : "gold"}>{set?.date ? "Scheduled" : "Draft"}</Badge>} />
      {saved && <p className="admin-notice success" role="status">{set?.date ? "Mathematics set scheduled." : "Mathematics draft saved."}</p>}
      {set?.date ? (
        <>
          <p className="admin-notice">Exercise date {dateLabel(set.date)}. Scheduled questions are read-only.</p>
          <QuestionEditor questions={set.questions} limit={25} locked kind="math" />
        </>
      ) : (
        <ActionForm action={saveMath} className="admin-editor" key={set?.version ?? "new"}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={set?.version ?? ""} />
          <QuestionEditor questions={set?.questions ?? []} limit={25} locked={false} kind="math" />
          <section className="admin-panel admin-editor-actions">
            <label>Colombo exercise date<input name="date" type="date" min={colomboDate()} /></label>
            <p>Scheduling locks all 25 questions and assigns the exercise to students of this grade on the selected date.</p>
            <button className="admin-button secondary-action" type="submit" formNoValidate>Save draft</button>
            <button className="admin-button" type="submit" name="intent" value="publish">Schedule set</button>
          </section>
        </ActionForm>
      )}
    </>
  );
}
