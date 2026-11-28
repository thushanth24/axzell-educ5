import Link from "next/link";
import { BookOpenCheck, Calculator, ClipboardList, UsersRound } from "lucide-react";
import { adminRead, type Overview } from "@/features/admin/data";
import { Header, Table } from "@/features/admin/ui";

export default async function AdminOverview() {
  const overview = await adminRead<Overview>("admin_overview");
  const cards = [
    { label: "Enrolled students", value: overview.students, href: "/admin/students", Icon: UsersRound },
    { label: "Math submissions", value: overview.submissions, href: "#mathematics-activity", Icon: BookOpenCheck },
    { label: "Quiz drafts", value: overview.quizDrafts, href: "/admin/quizzes?state=draft", Icon: ClipboardList },
    { label: "Scheduled math sets", value: overview.scheduledMath, href: "/admin/mathematics", Icon: Calculator },
  ];
  return (
    <>
      <Header title="Overview" description="Student enrollment, activity, and content across both grades." />
      <div className="admin-metrics">
        {cards.map(({ label, value, href, Icon }) => (
          <Link href={href} key={label} className="admin-metric">
            <span className="admin-icon"><Icon size={21} aria-hidden /></span><strong>{value.toLocaleString("en-LK")}</strong><span>{label}</span>
          </Link>
        ))}
      </div>
      <section id="mathematics-activity" className="admin-panel">
        <h2>Daily Mathematics activity</h2>
        <Table label="Daily Mathematics activity by grade" headings={["Grade", "Enrolled students", "Submissions", "Average marks"]}>
          {overview.grades.map(({ grade, students, submissions, average }) => (
            <tr key={grade}><th scope="row">Grade {grade}</th><td>{students}</td><td>{submissions}</td>
              <td>{average === null ? "—" : `${average} / 100`}</td></tr>
          ))}
        </Table>
      </section>
    </>
  );
}
