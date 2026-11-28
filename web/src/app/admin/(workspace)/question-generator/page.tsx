import Link from "next/link";
import { Cpu } from "lucide-react";
import { generatorPath, templatesPath, type GenerationBatchRow } from "@/features/admin/bank-model";
import { adminRead, pageSize, readPage } from "@/features/admin/data";
import { syncAndListTemplates } from "@/features/admin/generator-actions";
import { GeneratorWorkspace } from "@/features/admin/generator-workspace";
import { Badge, dateLabel, Header, Pagination, Table, type Filters } from "@/features/admin/ui";
import { getTemplateById } from "@/lib/question-bank/templates/registry";

export default async function QuestionGeneratorPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const page = Math.min(readPage(params.page), 40_001);
  const [{ settings, templates }, batches] = await Promise.all([
    syncAndListTemplates(),
    adminRead<GenerationBatchRow[]>("admin_generation_batches", { p_offset: (page - 1) * pageSize }),
  ]);

  return (
    <>
      <Header
        title="Question Generator"
        description="Generate deterministic, seeded Tamil questions across 32 syllabus templates and save them for review."
        action={
          <Link href={templatesPath} className="admin-button secondary-action">
            <Cpu size={17} aria-hidden />Manage templates
          </Link>
        }
      />

      <GeneratorWorkspace templates={templates.filter((row) => getTemplateById(row.template_id)?.version === row.version)} settings={settings} />

      <section className="admin-panel" style={{ marginTop: "1.5rem" }}>
        <h2>Generation batch history</h2>
        <Table
          label="Generation batch history"
          headings={["Date", "Template", "Grade", "Difficulty", "Seed", "Requested", "Saved", "Duplicates", "Status"]}
        >
          {batches.slice(0, pageSize).map((batch) => (
            <tr key={batch.id}>
              <td>{dateLabel(batch.created_at)}</td>
              <td>{batch.template_id ? `${batch.template_id} v${batch.template_version}` : "Template group"}</td>
              <td>{batch.grade_id}</td>
              <td>{batch.difficulty}</td>
              <td>{batch.base_seed}</td>
              <td>{batch.requested_count}</td>
              <td>{batch.saved_count}</td>
              <td>{batch.duplicate_count}</td>
              <td>
                <Badge tone={batch.status === "completed" ? "green" : batch.status === "partial" ? "gold" : "muted"}>
                  {batch.status}
                </Badge>
              </td>
            </tr>
          ))}
          {batches.length === 0 && (
            <tr>
              <td colSpan={9} className="admin-empty">No generation batches recorded yet.</td>
            </tr>
          )}
        </Table>
        <Pagination path={generatorPath} page={page} next={batches.length > pageSize} filters={{}} />
      </section>
    </>
  );
}
