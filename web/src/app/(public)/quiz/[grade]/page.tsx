import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseGrade } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { QuizExperience } from "@/features/quiz/quiz-experience";

export const metadata: Metadata = { title: ta.today };

export default async function QuizPage({ params }: PageProps<"/quiz/[grade]">) {
  const grade = parseGrade((await params).grade);
  if (!grade) notFound();
  return <QuizExperience grade={grade} />;
}
