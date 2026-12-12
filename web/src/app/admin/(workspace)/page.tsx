import Link from "next/link";
import { CalendarDays, ClipboardList } from "lucide-react";
import { adminRead, type Overview } from "@/features/admin/data";
import { Header } from "@/features/admin/ui";

export default async function AdminOverview() {
  const overview = await adminRead<Overview>("admin_overview");
  const cards = [
    { label: "Quiz calendar", href: "/admin/quiz-calendar", Icon: CalendarDays },
    { label: "Quiz drafts", value: overview.quizDrafts, href: "/admin/quizzes?state=draft", Icon: ClipboardList },
  ];
  return (
    <>
      <Header title="Overview" description="Manage the daily scholarship quiz for each grade." />
      <div className="admin-metrics">
        {cards.map(({ label, value, href, Icon }) => (
          <Link href={href} key={label} className="admin-metric">
            <span className="admin-icon"><Icon size={21} aria-hidden /></span>{value !== undefined && <strong>{value.toLocaleString("en-LK")}</strong>}<span>{label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
