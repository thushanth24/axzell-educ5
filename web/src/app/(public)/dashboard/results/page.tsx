import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { StudentResults } from "@/features/quiz/student-results";

export const metadata: Metadata = { title: "Past results" };

export default function StudentResultsPage() {
  return (
    <PageContainer className="student-page">
      <h1>Past results</h1>
      <p>See the quizzes completed in this browser.</p>
      <StudentResults />
    </PageContainer>
  );
}
