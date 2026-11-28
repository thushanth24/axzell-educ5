import { saveStudent } from "@/features/admin/actions";
import { studentRecord } from "@/features/admin/data";
import { ActionForm } from "@/features/admin/form";
import { StudentFields } from "@/features/admin/student-fields";
import { Badge, dateLabel, Header, Table, type Filters } from "@/features/admin/ui";

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Filters> }) {
  const { id } = await params;
  const student = await studentRecord(id);
  const saved = (await searchParams).saved === "1";
  return (
    <>
      <Header title={student.name ?? "Student record"} description={student.email ?? undefined} back={{ href: "/admin/students", label: "Students" }} />
      {saved && <p className="admin-notice success" role="status">Student record saved.</p>}
      <div className="admin-two-columns student-record">
        <section className="admin-panel">
          <h2>Enrollment details</h2>
          <ActionForm action={saveStudent}>
            <input type="hidden" name="id" value={student.id} />
            <StudentFields student={student} />
            <button className="admin-button" type="submit">Save student</button>
          </ActionForm>
        </section>
        <section className="admin-panel">
          <h2>Daily Mathematics history</h2>
          <Table label="Student mathematics history" headings={["Date", "Grade", "Status", "Marks"]}>
            {student.attempts.map((attempt) => (
              <tr key={attempt.date}>
                <th scope="row">{dateLabel(attempt.date)}</th><td>Grade {attempt.grade}</td>
                <td><Badge tone={attempt.submittedAt ? "green" : "gold"}>{attempt.submittedAt ? "Submitted" : "In progress"}</Badge></td>
                <td>{attempt.marks === null ? "—" : `${attempt.marks} / 100`}</td>
              </tr>
            ))}
            {student.attempts.length === 0 && <tr><td colSpan={4} className="admin-empty">No mathematics attempts yet.</td></tr>}
          </Table>
        </section>
      </div>
    </>
  );
}
