import { requireAdmin } from "@/lib/supabase/admin";
import { saveStudent } from "@/features/admin/actions";
import { ActionForm } from "@/features/admin/form";
import { StudentFields } from "@/features/admin/student-fields";
import { Header } from "@/features/admin/ui";

export default async function NewStudent() {
  await requireAdmin();
  return (
    <>
      <Header title="Add student" back={{ href: "/admin/students", label: "Students" }} />
      <div className="admin-two-columns">
        <section className="admin-panel">
          <h2>Create an account</h2>
          <p className="admin-muted">Issue an email and password for Daily Mathematics on web and mobile.</p>
          <ActionForm action={saveStudent}>
            <input type="hidden" name="mode" value="create" />
            <StudentFields />
            <label>Student email<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
            <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
            <button className="admin-button" type="submit">Create and enroll</button>
          </ActionForm>
        </section>
        <section className="admin-panel">
          <h2>Link an existing account</h2>
          <p className="admin-muted">Enroll a student who already has a confirmed Supabase Auth account.</p>
          <ActionForm action={saveStudent}>
            <input type="hidden" name="mode" value="link" />
            <StudentFields />
            <label>Account email<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
            <button className="admin-button" type="submit">Link and enroll</button>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
