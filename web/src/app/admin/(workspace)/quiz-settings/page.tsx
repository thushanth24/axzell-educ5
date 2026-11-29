import { adminRead } from "@/features/admin/data";
import { QuizSettingsForm, type QuizSettingRow } from "@/features/admin/quiz-settings-form";
import { Header } from "@/features/admin/ui";
import type { TaxonomyCatalog } from "@/lib/question-bank/validation";

export default async function QuizSettingsPage() {
  const [settings, taxonomy] = await Promise.all([
    adminRead<QuizSettingRow[]>("admin_quiz_settings"),
    adminRead<TaxonomyCatalog>("admin_bank_taxonomy"),
  ]);
  return (
    <>
      <Header
        title="Quiz Generation Settings"
        description="Configure independent Grade 4 and Grade 5 daily question counts, category allocations, caps, publication time, and stock thresholds."
      />
      <div className="admin-stack">
        {settings.map((setting) => (
          <QuizSettingsForm key={setting.grade_id} setting={setting}
            topics={taxonomy.topics.filter((topic) => taxonomy.categories.some((category) => category.id === topic.category_id && category.active))} />
        ))}
      </div>
    </>
  );
}
