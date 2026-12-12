import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SignOut } from "@/features/auth/sign-out";
import { StudentGradeForm } from "@/features/auth/student-grade-form";
import { selectedStudentGrade } from "@/lib/supabase/student-grade";

export const metadata: Metadata = { title: "Choose your grade" };

export default async function ChooseGradePage() {
  if (await selectedStudentGrade()) redirect("/dashboard");

  return (
    <PageContainer className="student-page">
      <h1>Choose your grade</h1>
      <p>Choose Grade 4 or Grade 5. This account will use that grade for quizzes and WhatsApp.</p>
      <StudentGradeForm />
      <SignOut />
    </PageContainer>
  );
}
