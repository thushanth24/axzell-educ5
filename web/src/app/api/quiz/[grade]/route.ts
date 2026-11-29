import { parseGrade } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { colomboDate } from "@/lib/quiz/date";
import { isAnswers, QuizError } from "@/lib/quiz/model";
import { getQuizProvider } from "@/lib/quiz/provider";
import { createQuizSupabase } from "@/lib/supabase/client";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

function failure(error: unknown) {
  if (error && typeof error === "object" && "code" in error && error.code === "PT429") {
    return json({ message: ta.retry }, 429);
  }
  if (error instanceof QuizError) {
    if (error.code === "unavailable") return json({ message: ta.unavailable }, 404);
    return json({ message: ta.error }, 400);
  }
  console.error("Quiz request failed", error);
  return json({ message: ta.error }, 503);
}

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function readQuizRequest(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let content = "";
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(content + decoder.decode());
    bytes += value.byteLength;
    if (bytes > 12288) {
      await reader.cancel();
      return null;
    }
    content += decoder.decode(value, { stream: true });
  }
}

export async function GET(_request: Request, { params }: RouteContext<"/api/quiz/[grade]">) {
  const grade = parseGrade((await params).grade);
  if (!grade) return json({ message: ta.notFound }, 404);
  try {
    const quiz = await getQuizProvider().getDailyQuiz(grade);
    return json({ date: quiz?.quizDate ?? colomboDate(), quiz });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, { params }: RouteContext<"/api/quiz/[grade]">) {
  const grade = parseGrade((await params).grade);
  if (!grade) return json({ message: ta.notFound }, 404);
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return json({ message: ta.error }, 415);
  }
  try {
    const body = await readQuizRequest(request).catch(() => null);
    if (body?.report === true) {
      if (process.env.QUIZ_DATA_MODE === "mock") return json({ message: ta.unavailable }, 404);
      if (typeof body.quizId !== "string" || !uuid.test(body.quizId)
        || typeof body.questionId !== "string" || !uuid.test(body.questionId)
        || typeof body.reason !== "string" || !body.reason.trim() || body.reason.length > 500) {
        return json({ message: ta.error }, 400);
      }
      const { error } = await createQuizSupabase().rpc("report_quiz_question", {
        p_quiz_id: body.quizId, p_question_id: body.questionId, p_reason: body.reason,
      });
      if (error?.code === "P0002") return json({ message: ta.unavailable }, 404);
      if (error?.code === "22023") return json({ message: ta.error }, 400);
      if (error) throw error;
      return json({ reported: true });
    }
    if (typeof body?.quizId !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(body.quizId) || !isAnswers(body.answers)) {
      return json({ message: ta.error }, 400);
    }
    const attemptKey = body.attemptKey;
    if (attemptKey !== undefined && (typeof attemptKey !== "string" || !uuid.test(attemptKey))) {
      return json({ message: ta.error }, 400);
    }
    return json(await getQuizProvider().submit({ grade, quizId: body.quizId, answers: body.answers, attemptKey }));
  } catch (error) {
    return failure(error);
  }
}
