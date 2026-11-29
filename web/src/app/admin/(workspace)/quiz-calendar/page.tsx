import Link from "next/link";
import { builderPath } from "@/features/admin/bank-model";
import { adminRead, readGrade } from "@/features/admin/data";
import { AutomationTriggerForm, CancelQuizButton } from "@/features/admin/ops-triggers";
import { Badge, dateLabel, GradeSelect, Header, picked, Table, type Filters } from "@/features/admin/ui";
import { colomboDate } from "@/lib/quiz/date";

type CalendarSlot = { id?: string; status: string; published_at?: string | null; count?: number } | null;
type CalendarDay = { quiz_date: string; grade4: CalendarSlot; grade5: CalendarSlot };
const statuses = {
  missing: "Not prepared", draft: "Draft", ready: "Ready to schedule", scheduled: "Scheduled",
  published: "Published", cancelled: "Cancelled", failed_validation: "Failed validation",
};
const covered = (slot: CalendarSlot) => slot?.status === "scheduled" || slot?.status === "published";

export default async function QuizCalendarPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const rawMonth = picked(params.month);
  const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : colomboDate().slice(0, 7);
  const days = await adminRead<CalendarDay[]>("admin_quiz_calendar", { p_month: month });
  const grade = readGrade(picked(params.grade));
  const status = picked(params.status);
  const columns = grade ? [grade] : [4, 5] as const;
  const slotFor = (day: CalendarDay, selectedGrade: 4 | 5) => selectedGrade === 4 ? day.grade4 : day.grade5;
  const filtered = days.filter((day) => !status || columns.some((selectedGrade) => (slotFor(day, selectedGrade)?.status ?? "missing") === status));

  return (
    <>
      <Header
        title="Quiz Calendar"
        description="Monthly Grade 4 and Grade 5 Scholarship Quiz schedule and advance coverage."
        action={<Link href={builderPath} className="admin-button secondary-action">Quiz Builder</Link>}
      />
      <section className="admin-panel">
        <div className="admin-bank-toolbar" style={{ justifyContent: "space-between" }}>
          <form className="admin-filters" action="/admin/quiz-calendar">
            <label>Month<input name="month" type="month" defaultValue={month} /></label>
            <label>Grade<GradeSelect value={grade ?? ""} all /></label>
            <label>Status<select name="status" defaultValue={status}>
              <option value="">All</option>
              {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <button type="submit" className="admin-button secondary-action">Load month</button>
          </form>
          <AutomationTriggerForm />
        </div>
        <p>Scheduled or published days in {month}. Grade 4: {days.filter((day) => covered(day.grade4)).length}. Grade 5: {days.filter((day) => covered(day.grade5)).length}. Both grades: {days.filter((day) => covered(day.grade4) && covered(day.grade5)).length}.</p>

        <Table label="Monthly quiz calendar" headings={["Date (Colombo)", ...columns.map((selectedGrade) => `Grade ${selectedGrade}`)]}>
          {filtered.map((day) => (
            <tr key={day.quiz_date}>
              <th scope="row">{dateLabel(day.quiz_date)}</th>
              {columns.map((selectedGrade) => {
                const slot = slotFor(day, selectedGrade);
                return <td key={selectedGrade}>
                  {slot ? (
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                      <Badge tone={slot.status === "published" || slot.status === "scheduled" ? "green" : "gold"}>
                        {statuses[slot.status as keyof typeof statuses] ?? slot.status}{slot.count !== undefined && ` (${slot.count})`}
                      </Badge>
                      {slot.id
                        ? <Link href={`${builderPath}?id=${slot.id}`} className="admin-back">Open</Link>
                        : <Link href={`${builderPath}?grade=${selectedGrade}&date=${day.quiz_date}`}>Prepare</Link>}
                      {slot.id && !["published", "cancelled"].includes(slot.status)
                        && (!slot.published_at || new Date(slot.published_at) > new Date())
                        && <CancelQuizButton quizId={slot.id} />}
                    </div>
                  ) : (
                    <Link href={`${builderPath}?grade=${selectedGrade}&date=${day.quiz_date}`}>Prepare</Link>
                  )}
                </td>;
              })}
            </tr>
          ))}
          {filtered.length === 0 && <tr><td colSpan={columns.length + 1} className="admin-empty">No days match these filters.</td></tr>}
        </Table>
      </section>
    </>
  );
}
