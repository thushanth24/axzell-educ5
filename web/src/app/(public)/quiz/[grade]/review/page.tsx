import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { LoadingState } from "@/components/ui/states";
import { parseGrade } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { ResultsExperience } from "@/features/quiz/results-experience";

export const metadata: Metadata = { title: ta.review };

export default async function ReviewPage({ params }: PageProps<"/quiz/[grade]/review">) {
  const grade = parseGrade((await params).grade);
  if (!grade) notFound();
  return <Suspense fallback={<PageContainer className="subpage review-page"><LoadingState /></PageContainer>}>
    <ResultsExperience grade={grade} review />
  </Suspense>;
}
