import { requireAdmin } from "@/lib/supabase/admin";
import { QuizEditor } from "@/features/admin/quiz-editor";

export default async function NewQuizPage() {
  await requireAdmin();
  return <QuizEditor />;
}
