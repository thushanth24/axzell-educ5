import Link from "next/link";
import { UserRoundPlus } from "lucide-react";
import { adminRead, pageSize, readGrade, readPage, type Student } from "@/features/admin/data";
import { Badge, GradeSelect, Header, Pagination, picked, Table, type Filters } from "@/features/admin/ui";

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams;
  const q = picked(filters.q).trim().slice(0, 120);
  const grade = readGrade(picked(filters.grade));
  const page = readPage(filters.page);
  const students = await adminRead<Student[]>("admin_students", { p_query: q, p_grade: grade, p_offset: (page - 1) * pageSize });
  return (
    <>
      <Header title="Students" description="Manage student enrollment and review Daily Mathematics results." action={
        <Link href="/admin/students/new" className="admin-button"><UserRoundPlus size={18} aria-hidden />Add student</Link>
      } />
      <section className="admin-panel">
        <form className="admin-filters" action="/admin/students">
          <label>Search students<input name="q" type="search" placeholder="Name or email" defaultValue={q} maxLength={120} /></label>
          <label>Grade<GradeSelect value={grade ?? ""} all /></label>
          <button className="admin-button secondary-action" type="submit">Filter</button>
          {(q || grade) && <Link href="/admin/students" className="admin-back">Clear filters</Link>}
        </form>
        <Table label="Student directory" headings={["Student", "Email", "Grade", ""]}>
          {students.slice(0, pageSize).map((student) => (
            <tr key={student.id}>
              <th scope="row">{student.name ?? "Unnamed student"}</th><td>{student.email ?? "—"}</td>
              <td><Badge tone={student.grade === 4 ? "green" : "gold"}>Grade {student.grade}</Badge></td>
              <td><Link className="admin-back" href={`/admin/students/${student.id}`} aria-label={`View ${student.name ?? student.email ?? "student"}`}>View record</Link></td>
            </tr>
          ))}
          {students.length === 0 && <tr><td colSpan={4} className="admin-empty">No students found.</td></tr>}
        </Table>
        <Pagination path="/admin/students" page={page} next={students.length > pageSize} filters={{ q, grade: grade?.toString() ?? "" }} />
      </section>
    </>
  );
}
