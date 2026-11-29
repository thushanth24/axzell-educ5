export const bankPath = "/admin/question-bank";
export const importPath = "/admin/question-import";
export const generatorPath = "/admin/question-generator";
export const templatesPath = "/admin/question-templates";
export const reviewPath = "/admin/question-review";
export const taxonomyPath = "/admin/question-taxonomy";
export const builderPath = "/admin/quiz-builder";
export const calendarPath = "/admin/quiz-calendar";
export const publishedPath = "/admin/published-quizzes";
export const alertsPath = "/admin/question-alerts";
export const analyticsPath = "/admin/question-analytics";
export const settingsPath = "/admin/quiz-settings";

export type ImportBatchRow = {
  id: string;
  filename: string | null;
  schema_version: number;
  status: "processing" | "completed" | "partial" | "failed";
  total_rows: number;
  valid_rows: number;
  selected_rows: number;
  imported_count: number;
  duplicate_count: number;
  error_count: number;
  near_match_threshold: number;
  created_at: string;
  completed_at: string | null;
};

export const difficulties = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const questionStatuses = {
  draft: "Draft", pending_review: "Pending review", approved: "Approved", rejected: "Rejected", archived: "Archived",
};
export const questionSources = { manual: "Manual", imported: "Imported", generated: "Generated", legacy: "Legacy" };
export const usageFilters = { unused: "Unused and unreserved", published: "Published", scheduled: "Scheduled" };
export const bankSorts = { newest: "Recently updated", oldest: "Least recently updated", question: "Question text" };

export type TaxonomyEntry = {
  id: string; slug: string; name_ta: string; active: boolean; updated_at: string;
};
export type Topic = TaxonomyEntry & { category_id: string; parent_id: string | null; grades: (4 | 5)[] };
export type Taxonomy = { categories: TaxonomyEntry[]; topics: Topic[] };

export type BankRow = {
  id: string; grade: 4 | 5; text: string; category_name: string | null; topic_name: string | null;
  subtopic_name: string | null; difficulty: keyof typeof difficulties | null;
  status: keyof typeof questionStatuses; source: keyof typeof questionSources; updated_at: string;
};

export type BankQuestion = BankRow & {
  version_id: string; version: number; language: "ta";
  category_id: string | null; category: string | null; topic_id: string | null; topic: string | null; subtopic: string | null;
  options: (string | null)[]; correct: number | null; explanation: string | null;
  image_url: string | null; image_alt: string | null; youtube_id: string | null;
  source_reference: string | null; source_permission: string | null;
  template_id: string | null; template_version: number | null; seed: string | null;
  parameters: Record<string, unknown> | null; normalized_hash: string | null;
  creator_id: string | null; reviewer_id: string | null; approved_at: string | null; created_at: string;
};

export type ReviewHistoryEntry = {
  id: string;
  version: number;
  actor_id: string | null;
  action: "created" | "edited" | "submitted_for_review" | "approved" | "rejected" | "revoked" | "archived" | "restored";
  from_status: keyof typeof questionStatuses | null;
  to_status: keyof typeof questionStatuses;
  reason: string | null;
  factual_verified: boolean;
  created_at: string;
};

export type ReplacementFlag = {
  quiz_id: string;
  grade_id: 4 | 5;
  quiz_date: string;
  reason: string;
  flagged_at: string;
};

export type ReviewQueueItem = {
  id: string;
  version_id: string;
  version: number;
  grade: 4 | 5;
  status: keyof typeof questionStatuses;
  source: keyof typeof questionSources;
  difficulty: keyof typeof difficulties | null;
  category_name: string | null;
  topic_name: string | null;
  subtopic_name: string | null;
  text: string;
  options: (string | null)[];
  correct: number | null;
  explanation: string | null;
  image_url: string | null;
  image_alt: string | null;
  youtube_id: string | null;
  source_reference: string | null;
  source_permission: string | null;
  import_batch_id: string | null;
  generation_batch_id: string | null;
  template_id: string | null;
  template_version: number | null;
  rejection_reason: string | null;
  updated_at: string;
  near_matches: { bank_id: string; text: string; similarity: number }[];
};

export type TemplateRecord = {
  template_id: string;
  version: number;
  name: string;
  category_slug: string;
  topic_slug: string;
  subtopic_slug: string | null;
  grades: (4 | 5)[];
  difficulties: ("easy" | "medium" | "hard")[];
  enabled: boolean;
  approval_status: "draft" | "approved" | "revoked";
  approved_by: string | null;
  approved_at: string | null;
  revocation_reason: string | null;
  config: Record<string, unknown>;
  updated_at: string;
  generated_count: number;
  approved_count: number;
  published_count: number;
  audit_history: {
    id: string;
    actor_id: string | null;
    action: string;
    reason: string | null;
    details: Record<string, unknown> | null;
    created_at: string;
  }[];
};

export type GenerationBatchRow = {
  id: string;
  template_id: string | null;
  template_version: number | null;
  grade_id: 4 | 5;
  difficulty: "easy" | "medium" | "hard";
  base_seed: string;
  requested_count: number;
  generated_count: number;
  saved_count: number;
  duplicate_count: number;
  error_count: number;
  auto_approved: boolean;
  status: "completed" | "partial" | "failed";
  created_at: string;
  completed_at: string;
};

export type BankDetail = BankQuestion & {
  rejection_reason?: string | null;
  published_count: number; scheduled_count: number; last_published_date: string | null;
  usage: { quiz_id: string; grade_id: 4 | 5; quiz_date: string; position: number; state: "draft" | "scheduled" | "published" }[];
  review_history?: ReviewHistoryEntry[];
  replacement_flags?: ReplacementFlag[];
};

export function topicLabel(topic: Topic, topics: Topic[]) {
  const parent = topics.find(({ id }) => id === topic.parent_id);
  return parent ? `${parent.name_ta} › ${topic.name_ta}` : topic.name_ta;
}

export function isTopicAvailable(topic: Topic, topics: Topic[], grade: 4 | 5) {
  const parent = topics.find(({ id }) => id === topic.parent_id);
  return topic.active && topic.grades.includes(grade)
    && (!topic.parent_id || Boolean(parent?.active && parent.grades.includes(grade)));
}
