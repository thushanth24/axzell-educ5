import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SignOut } from "@/features/auth/sign-out";
import { StudentGradeForm } from "@/features/auth/student-grade-form";
import { selectedStudentGrade } from "@/lib/supabase/student-grade";

export const metadata: Metadata = { title: "Set up your student profile" };

export default async function ChooseGradePage() {
  if (await selectedStudentGrade()) redirect("/dashboard");

  return (
    <PageContainer className="student-page">
      <h1>Set up your student profile</h1>
      <p>Enter the student’s name and choose their grade for quizzes and WhatsApp.</p>
      <StudentGradeForm />
      <SignOut />
    </PageContainer>
  );
}
