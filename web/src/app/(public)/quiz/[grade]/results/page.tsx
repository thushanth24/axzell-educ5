import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { LoadingState } from "@/components/ui/states";
import { parseGrade } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { ResultsExperience } from "@/features/quiz/results-experience";

export const metadata: Metadata = { title: ta.results };

export default async function ResultsPage({ params }: PageProps<"/quiz/[grade]/results">) {
  const grade = parseGrade((await params).grade);
  if (!grade) notFound();
  return <Suspense fallback={<PageContainer className="subpage narrow"><LoadingState /></PageContainer>}>
    <ResultsExperience grade={grade} />
  </Suspense>;
}
