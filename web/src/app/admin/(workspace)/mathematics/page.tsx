import Link from "next/link";
import { adminRead, type MathSet } from "@/features/admin/data";
import { Badge, dateLabel, Header, Table } from "@/features/admin/ui";

export default async function MathSetsPage() {
  const sets = await adminRead<MathSet[]>("admin_math_sets");
  return (
    <>
      <Header title="Daily Mathematics" description="Manage the five exercise sets per grade and their Colombo release dates." />
      {([4, 5] as const).map((grade) => (
        <section key={grade} className="admin-panel">
          <h2>Grade {grade}</h2>
          <Table label={`Grade ${grade} mathematics sets`} headings={["Exercise", "Questions", "Colombo date", "Status", ""]}>
            {Array.from({ length: 5 }, (_, index) => {
              const day = index + 1;
              const id = `G${grade}-D${day}`;
              const set = sets.find((item) => item.id === id);
              return (
                <tr key={id}>
                  <th scope="row">Day {day}</th><td>{set?.count ?? 0} / 25</td>
                  <td>{set?.date ? dateLabel(set.date) : "—"}</td>
                  <td><Badge tone={set?.date ? "green" : set ? "gold" : "muted"}>{set?.date ? "Scheduled" : set ? "Draft" : "Empty"}</Badge></td>
                  <td><Link href={`/admin/mathematics/${id}`} className="admin-back">{set?.date ? "View set" : set ? "Edit draft" : "Create draft"}</Link></td>
                </tr>
              );
            })}
          </Table>
        </section>
      ))}
    </>
  );
}
