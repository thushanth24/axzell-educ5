import { notFound } from "next/navigation";
import { adminRead, uuid, type QuizEditorData } from "@/features/admin/data";
import { QuizEditor } from "@/features/admin/quiz-editor";
import type { Filters } from "@/features/admin/ui";

export default async function QuizPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Filters> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const quiz = await adminRead<QuizEditorData | null>("admin_quiz_editor", { p_id: id });
  if (!quiz) notFound();
  return <QuizEditor quiz={quiz} saved={(await searchParams).saved === "1"} />;
}
