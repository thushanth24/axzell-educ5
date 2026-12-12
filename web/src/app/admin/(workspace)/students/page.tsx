import { Search, Smartphone, UsersRound } from "lucide-react";
import Link from "next/link";
import { setScholarshipGrade } from "@/features/admin/actions";
import { adminRead, pageSize, readGrade, readPage, type Grade } from "@/features/admin/data";
import { AdminDialog } from "@/features/admin/dialog";
import { ActionForm } from "@/features/admin/form";
import { Badge, GradeSelect, Header, Pagination, picked, queryLink, Table, type Filters } from "@/features/admin/ui";

type ScholarshipStudent = { id: string; phone: string; name: string | null; grade: Grade | null };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams;
  const query = picked(filters.q).trim().slice(0, 80);
  const grade = readGrade(picked(filters.grade));
  const page = readPage(filters.page);
  const students = await adminRead<ScholarshipStudent[]>("admin_scholarship_students", {
    p_query: query,
    p_grade: grade,
    p_offset: (page - 1) * pageSize,
  });

  const rows = students.slice(0, pageSize);
  const hasFilters = Boolean(query || grade);

  return (
    <>
      <Header title="Students" description="Find verified student accounts and manage scholarship quiz grades." />
      <section className="admin-student-directory" aria-labelledby="student-directory-title">
        <header className="admin-student-directory-header">
          <span className="admin-icon"><UsersRound size={21} aria-hidden /></span>
          <div>
            <h2 id="student-directory-title">Student directory</h2>
            <p>{rows.length} {rows.length === 1 ? "student" : "students"} on this page</p>
          </div>
        </header>
        <form
          className="admin-student-filters"
          action="/admin/students"
          key={queryLink("/admin/students", { q: query, grade: grade ?? "" })}
        >
          <label className="admin-student-search">
            Name or phone number
            <span>
              <Search size={17} aria-hidden />
              <input name="q" type="search" placeholder="Search by name or phone" defaultValue={query} maxLength={80} />
            </span>
          </label>
          <label>Grade<GradeSelect value={grade ?? ""} all /></label>
          <button className="admin-button" type="submit">Filter</button>
          {hasFilters && <Link href="/admin/students" className="admin-back">Clear filters</Link>}
        </form>
        <Table label="Student directory" headings={["Student", "Grade", "Actions"]}>
          {rows.map((student) => {
            const phone = student.phone.startsWith("+") ? student.phone : `+${student.phone}`;
            return (
              <tr key={student.id}>
                <th scope="row">
                  <span className="admin-student-name">{student.name ?? "Name not provided"}</span>
                  <span className="admin-student-phone">
                    <Smartphone size={16} aria-hidden />
                    {phone}
                  </span>
                </th>
                <td><Badge tone={student.grade ? "green" : "muted"}>{student.grade ? `Grade ${student.grade}` : "Unassigned"}</Badge></td>
                <td>
                  <AdminDialog trigger="Edit grade" title={`Edit grade for ${student.name ?? phone}`}>
                    <ActionForm action={setScholarshipGrade}>
                      <input type="hidden" name="id" value={student.id} />
                      <label>Grade<GradeSelect key={student.grade} value={student.grade ?? ""} /></label>
                      <button className="admin-button secondary-action" type="submit">Save grade</button>
                    </ActionForm>
                  </AdminDialog>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className="admin-empty admin-student-empty">
                <strong>{hasFilters ? "No matching students" : "No students on this page"}</strong>
                {hasFilters && <span>Try a different name, phone number, or grade.</span>}
              </td>
            </tr>
          )}
        </Table>
        {(page > 1 || students.length > pageSize) && (
          <footer className="admin-student-pagination">
            <Pagination path="/admin/students" page={page} next={students.length > pageSize} filters={{ q: query, grade: grade?.toString() ?? "" }} />
          </footer>
        )}
      </section>
    </>
  );
}
