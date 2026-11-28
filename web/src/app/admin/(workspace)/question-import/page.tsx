import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { bankTaxonomy } from "@/features/admin/bank-data";
import { bankPath, importPath, type ImportBatchRow } from "@/features/admin/bank-model";
import { adminRead, pageSize, readPage } from "@/features/admin/data";
import { ImportWorkspace } from "@/features/admin/import-workspace";
import { Badge, dateLabel, Header, Pagination, Table, type Filters } from "@/features/admin/ui";
import { getImportLimits } from "@/lib/question-bank/schema-v1";

export default async function QuestionImportPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const page = Math.min(readPage(params.page), 40_001);
  const offset = (page - 1) * pageSize;
  const limits = getImportLimits();

  const [taxonomy, batches] = await Promise.all([
    bankTaxonomy(),
    adminRead<ImportBatchRow[]>("admin_import_batches", { p_offset: offset }),
  ]);

  return (
    <>
      <Header
        title="Bulk Import"
        description="Validate, deduplicate, map taxonomy, and import Tamil questions as pending review using JSON schema version 1."
        action={
          <Link href={bankPath} className="admin-button secondary-action">
            <ArrowLeft size={17} aria-hidden />Question Bank
          </Link>
        }
      />

      <ImportWorkspace
        taxonomy={taxonomy}
        limits={{
          maxBytes: limits.maxBytes,
          maxRows: limits.maxRows,
          defaultThreshold: limits.defaultThreshold,
        }}
      />

      <section className="admin-panel" style={{ marginTop: "1.5rem" }}>
        <h2>Import batch history</h2>
        <Table
          label="Import batch history"
          headings={["Date", "File / Label", "Status", "Total", "Imported", "Duplicates", "Errors"]}
        >
          {batches.slice(0, pageSize).map((batch) => (
            <tr key={batch.id}>
              <td>{dateLabel(batch.created_at)}</td>
              <td>{batch.filename ?? "Pasted JSON"}</td>
              <td>
                <Badge tone={batch.status === "completed" ? "green" : batch.status === "partial" ? "gold" : "muted"}>
                  {batch.status}
                </Badge>
              </td>
              <td>{batch.total_rows}</td>
              <td>{batch.imported_count}</td>
              <td>{batch.duplicate_count}</td>
              <td>{batch.error_count}</td>
            </tr>
          ))}
          {batches.length === 0 && (
            <tr>
              <td colSpan={7} className="admin-empty">No import batches recorded yet.</td>
            </tr>
          )}
        </Table>
        <Pagination path={importPath} page={page} next={batches.length > pageSize} filters={{}} />
      </section>
    </>
  );
}
