import { getAdminAccess } from "@/lib/supabase/admin";
import { bankSearch } from "@/features/admin/bank-data";
import type { BankQuestion } from "@/features/admin/bank-model";
import { uuid } from "@/features/admin/data";

function exportQuestion(question: BankQuestion) {
  return {
    id: question.id,
    version: question.version,
    grade: question.grade,
    language: question.language,
    category: question.category,
    topic: question.topic,
    subtopic: question.subtopic,
    difficulty: question.difficulty,
    question: question.text,
    options: question.options,
    correctAnswerIndex: question.correct === null ? null : question.correct - 1,
    explanation: question.explanation,
    imageUrl: question.image_url,
    imageAlt: question.image_alt,
    youtubeId: question.youtube_id,
    sourceType: question.source,
    sourceReference: question.source_reference,
    sourcePermission: question.source_permission,
    templateId: question.template_id,
    templateVersion: question.template_version,
    seed: question.seed,
    parameters: question.parameters,
    status: question.status,
  };
}

export async function GET(request: Request) {
  const access = await getAdminAccess();
  if (access.status !== "allowed") {
    const status = access.status === "signed-out" ? 401 : access.status === "forbidden" ? 403 : 503;
    return Response.json({ error: "Question export requires an administrator session." }, { status, headers: { "Cache-Control": "no-store" } });
  }
  const query = new URL(request.url).searchParams;
  const id = query.get("id");
  const { page, args } = bankSearch(Object.fromEntries(query));
  if (id !== null && !uuid.test(id)) return new Response(null, { status: 404 });

  const { data, error } = id
    ? await access.supabase.rpc("admin_bank_question", { p_id: id })
    : await access.supabase.rpc("admin_bank_questions", { ...args, p_export: true });
  if (error) {
    console.error("Question Bank export failed", error.code);
    return Response.json({ error: "Question export is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (id && !data) return new Response(null, { status: 404 });
  const questions = (id ? [data] : data) as BankQuestion[];
  const filename = id ? `question-${id}.json` : `question-bank-page-${page}.json`;
  return new Response(JSON.stringify({ schemaVersion: 1, questions: questions.map(exportQuestion) }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
