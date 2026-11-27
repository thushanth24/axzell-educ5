import { parseGrade } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { colomboDate } from "@/lib/quiz/date";
import { isAnswers, QuizError } from "@/lib/quiz/model";
import { getQuizProvider } from "@/lib/quiz/provider";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

function failure(error: unknown) {
  if (error instanceof QuizError) {
    if (error.code === "unavailable") return json({ message: ta.unavailable }, 404);
    return json({ message: ta.error }, 400);
  }
  console.error("Quiz request failed", error);
  return json({ message: ta.error }, 503);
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
    const body = await request.json().catch(() => null);
    if (typeof body?.quizId !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(body.quizId) || !isAnswers(body.answers)) {
      return json({ message: ta.error }, 400);
    }
    return json(await getQuizProvider().submit({ grade, quizId: body.quizId, answers: body.answers }));
  } catch (error) {
    return failure(error);
  }
}
