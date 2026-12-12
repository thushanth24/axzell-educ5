import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { StudentResults } from "@/features/quiz/student-results";
import { selectedStudentGrade } from "@/lib/supabase/student-grade";

export const metadata: Metadata = { title: "Past results" };

export default async function StudentResultsPage() {
  const grade = await selectedStudentGrade();
  if (!grade) redirect("/dashboard/choose-grade");
  return (
    <PageContainer className="student-page">
      <h1>Past results</h1>
      <p>See the Grade {grade} quizzes completed in this browser.</p>
      <StudentResults grade={grade} />
    </PageContainer>
  );
}
