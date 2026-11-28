import Link from "next/link";
import { bankTaxonomy } from "@/features/admin/bank-data";
import { reviewPath, type ReviewQueueItem } from "@/features/admin/bank-model";
import { adminRead, pageSize, readGrade, readPage, uuid } from "@/features/admin/data";
import { ReviewQueueWorkspace } from "@/features/admin/review-queue";
import { GradeSelect, Header, Pagination, picked, queryLink, type Filters } from "@/features/admin/ui";

const REVIEW_STATUSES = {
  pending_review: "Pending review",
  draft: "Draft",
  rejected: "Rejected",
  approved: "Approved",
} as const;

export default async function QuestionReviewPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const page = Math.min(readPage(params.page), 40_001);
  const rawStatus = picked(params.status);
  const status = Object.hasOwn(REVIEW_STATUSES, rawStatus) ? rawStatus : "pending_review";
  const grade = readGrade(picked(params.grade));
  const rawCategory = picked(params.category);
  const category = uuid.test(rawCategory) ? rawCategory : "";
  const rawBatch = picked(params.importBatch);
  const importBatch = uuid.test(rawBatch) ? rawBatch : "";
  const rawGenerationBatch = picked(params.generationBatch);
  const generationBatch = uuid.test(rawGenerationBatch) ? rawGenerationBatch : "";
  const templateId = picked(params.templateId).trim().slice(0, 120);

  const filters = {
    status,
    grade: grade?.toString() ?? "",
    category,
    importBatch,
    generationBatch,
    templateId,
  };

  const [taxonomy, items] = await Promise.all([
    bankTaxonomy(),
    adminRead<ReviewQueueItem[]>("admin_review_queue", {
      p_status: status,
      p_grade: grade,
      p_category: category || null,
      p_import_batch: importBatch || null,
      p_generation_batch: generationBatch || null,
      p_template_id: templateId || null,
      p_offset: (page - 1) * pageSize,
    }),
  ]);

  return (
    <>
      <Header
        title="Review and Approval"
        description="Verify factual and educational accuracy of Tamil questions before they become eligible for Scholarship Quizzes."
      />

      <section className="admin-panel">
        <form className="admin-filters" action={reviewPath} key={queryLink(reviewPath, filters)}>
          <label>
            Status
            <select name="status" defaultValue={status}>
              {Object.entries(REVIEW_STATUSES).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Grade
            <GradeSelect value={filters.grade} all />
          </label>
          <label>
            Category
            <select name="category" defaultValue={category}>
              <option value="">All categories</option>
              {taxonomy.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name_ta}</option>
              ))}
            </select>
          </label>
          <label>
            Import batch ID
            <input name="importBatch" defaultValue={importBatch} placeholder="Optional UUID" maxLength={36} />
          </label>
          <label>
            Generation batch ID
            <input name="generationBatch" defaultValue={generationBatch} placeholder="Optional UUID" maxLength={36} />
          </label>
          <label>
            Template ID
            <input name="templateId" defaultValue={templateId} placeholder="Optional template ID" maxLength={120} />
          </label>
          <button type="submit" className="admin-button secondary-action">Filter</button>
          <Link href={reviewPath} className="admin-back">Reset</Link>
        </form>
      </section>

      <ReviewQueueWorkspace items={items.slice(0, pageSize)} />
      <Pagination path={reviewPath} page={page} next={items.length > pageSize} filters={filters} />
    </>
  );
}
