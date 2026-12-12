import Link from "next/link";
import type { ReactNode } from "react";
import { AdminDialog } from "./dialog";

export type Filters = Record<string, string | string[] | undefined>;

export function picked(value: Filters[string]) {
  return typeof value === "string" ? value : "";
}

export function queryLink(path: string, values: Record<string, string | number>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== "") query.set(key, String(value));
  }
  const search = query.toString();
  return search ? `${path}?${search}` : path;
}

export function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium", timeZone: "Asia/Colombo",
  }).format(new Date(date));
}

export function Header({ title, description, action, back }: {
  title: string; description?: string; action?: ReactNode; back?: { href: string; label: string };
}) {
  return (
    <header className="admin-page-header">
      <div>
        {back && <Link href={back.href} className="admin-back">{back.label}</Link>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function DetailDialog({ title, children }: { title: string; children: ReactNode }) {
  return <div className="admin-dialog-section"><AdminDialog title={title}>{children}</AdminDialog></div>;
}

export function GradeSelect({ name = "grade", value = "", all = false }: { name?: string; value?: string | number; all?: boolean }) {
  return (
    <select name={name} defaultValue={value} required={!all}>
      <option value="" disabled={!all}>{all ? "All grades" : "Choose a grade"}</option>
      <option value="4">Grade 4</option>
      <option value="5">Grade 5</option>
    </select>
  );
}

export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "green" | "gold" }) {
  return <span className="admin-badge" data-tone={tone}>{children}</span>;
}

export function Table({ headings, children, label }: { headings: string[]; children: ReactNode; label: string }) {
  return (
    <div className="admin-table">
      <table aria-label={label}>
        <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Pagination({ path, page, next, filters }: { path: string; page: number; next: boolean; filters: Record<string, string> }) {
  if (page === 1 && !next) return null;
  return (
    <nav className="admin-pagination" aria-label="Results pages">
      {page > 1 && <Link className="admin-button secondary-action" href={queryLink(path, { ...filters, page: page - 1 })}>Previous</Link>}
      <span>Page {page}</span>
      {next && <Link className="admin-button secondary-action" href={queryLink(path, { ...filters, page: page + 1 })}>Next</Link>}
    </nav>
  );
}
