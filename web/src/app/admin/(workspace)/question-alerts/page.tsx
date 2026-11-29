import { adminRead } from "@/features/admin/data";
import { AutomationTriggerForm, EvaluateAlertsButton, ReplenishCategoryForm, ResolveAlertButton } from "@/features/admin/ops-triggers";
import { Badge, dateLabel, Header, Table } from "@/features/admin/ui";

type OverviewData = {
  grades: {
    grade_id: 4 | 5;
    total: number;
    draft: number;
    pending_review: number;
    approved: number;
    rejected: number;
    archived: number;
    reserved: number;
    published_usage: number;
    by_difficulty: Record<string, number>;
    unused_approved: number;
    upcoming_days_covered: number;
    thresholds: { low: number; replenishment: number; critical: number };
    by_category: { category: string; name_ta: string; approved: number; unused_approved: number }[];
  }[];
  alerts: { id: string; grade_id: number | null; category_slug: string | null; severity: string; message: string; created_at: string }[];
  recent_jobs: {
    id: string; trigger_source: string; status: string; prepared_count: number; failed_count: number; started_at: string;
    details: { grade: number; date: string; shortages: { error?: string; shortfall?: number; category?: string; topic?: string; difficulty?: string }[] }[];
  }[];
  recent_batches: { id: string; source: string; status: string; created_at: string; saved_count: number; duplicate_count: number; error_count: number }[];
};

export default async function QuestionAlertsPage() {
  const overview = await adminRead<OverviewData>("admin_availability_overview");

  return (
    <>
      <Header
        title="Notifications and Alerts"
        description="Monitor per-grade approved stock, category deficits, reservations, advance coverage, and automation runs."
        action={<EvaluateAlertsButton />}
      />

      <div className="admin-two-columns">
        {overview.grades.map((g) => (
          <section key={g.grade_id} className="admin-panel">
            <h2>Grade {g.grade_id} stock</h2>
            <div className="admin-bank-toolbar">
              <Badge tone={g.unused_approved < g.thresholds.critical ? "gold" : "green"}>
                Unused approved: {g.unused_approved}
              </Badge>
              <span className="admin-badge">Reserved: {g.reserved}</span>
              <span className="admin-badge">Previously published: {g.published_usage}</span>
              <span className="admin-badge">Pending review: {g.pending_review}</span>
              <span className="admin-badge">Days covered: {g.upcoming_days_covered}</span>
            </div>
            <p>{g.total} total · {g.approved} approved · {g.draft} drafts · {g.rejected} rejected · {g.archived} archived</p>
            <p>Approved by difficulty. {["easy", "medium", "hard"].map((difficulty) => `${difficulty}: ${g.by_difficulty[difficulty] ?? 0}`).join(" · ")}</p>
            <details className="admin-bank-details" style={{ marginBottom: 0 }}>
              <summary>Category breakdown ({g.by_category.length})</summary>
              <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr" }}>
                <Table label={`Grade ${g.grade_id} category stock`} headings={["Category", "Approved", "Unused"]}>
                  {g.by_category.map((c) => (
                    <tr key={c.category}>
                      <td lang="ta-LK">{c.name_ta}</td>
                      <td>{c.approved}</td>
                      <td>{c.unused_approved}</td>
                    </tr>
                  ))}
                </Table>
              </div>
            </details>
          </section>
        ))}
      </div>

      <section className="admin-panel">
        <h2>Active deduplicated alerts ({overview.alerts.length})</h2>
        <Table label="Active alerts" headings={["Created", "Severity", "Message", ""]}>
          {overview.alerts.map((a) => (
            <tr key={a.id}>
              <td>{dateLabel(a.created_at)}</td>
              <td><Badge tone="gold">{a.severity}</Badge></td>
              <td>{a.message}</td>
              <td>
                {a.severity === "replenishment" && a.grade_id && a.category_slug && overview.grades.some((g) => g.grade_id === a.grade_id && g.unused_approved < g.thresholds.replenishment) &&
                  <ReplenishCategoryForm grade={a.grade_id} category={a.category_slug} />}
                <ResolveAlertButton alertId={a.id} />
              </td>
            </tr>
          ))}
          {overview.alerts.length === 0 && <tr><td colSpan={4} className="admin-empty">No open availability alerts.</td></tr>}
        </Table>
      </section>

      <section className="admin-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <h2>Recent automation runs</h2>
          <AutomationTriggerForm />
        </div>
        <Table label="Recent automation runs" headings={["Started", "Trigger", "Status", "Prepared", "Failed"]}>
          {overview.recent_jobs.map((j) => (
            <tr key={j.id}>
              <td>{dateLabel(j.started_at)}</td>
              <td>{j.trigger_source}</td>
              <td><Badge tone={j.status === "completed" ? "green" : "gold"}>{j.status}</Badge></td>
              <td>{j.prepared_count}</td>
              <td>
                {j.failed_count}
                {j.details.length > 0 && <details>
                  <summary>Shortages and errors</summary>
                  <ul>{j.details.map((slot) => (
                    <li key={`${slot.date}:${slot.grade}`}>
                      Grade {slot.grade} on {slot.date}. {slot.shortages?.map((item) => item.error ?? `${item.shortfall} ${item.category ?? item.topic ?? item.difficulty}`).join(", ")}
                    </li>
                  ))}</ul>
                </details>}
              </td>
            </tr>
          ))}
          {overview.recent_jobs.length === 0 && <tr><td colSpan={5} className="admin-empty">No automation runs recorded yet.</td></tr>}
        </Table>
      </section>

      <section className="admin-panel">
        <h2>Recent content batches</h2>
        <Table label="Recent content batches" headings={["Created", "Source", "Status", "Saved", "Duplicates", "Errors"]}>
          {overview.recent_batches.map((batch) => (
            <tr key={batch.id}>
              <td>{dateLabel(batch.created_at)}</td><td>{batch.source}</td><td>{batch.status}</td>
              <td>{batch.saved_count}</td><td>{batch.duplicate_count}</td><td>{batch.error_count}</td>
            </tr>
          ))}
          {overview.recent_batches.length === 0 && <tr><td colSpan={6} className="admin-empty">No content batches recorded yet.</td></tr>}
        </Table>
      </section>
    </>
  );
}
