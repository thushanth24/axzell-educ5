import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SignOut } from "@/features/auth/sign-out";
import { selectedStudentGrade } from "@/lib/supabase/student-grade";

export const metadata: Metadata = { title: "Your account" };

export default async function StudentAccountPage() {
  const grade = await selectedStudentGrade();
  if (!grade) redirect("/dashboard/choose-grade");
  return (
    <PageContainer className="student-page">
      <h1>Your account</h1>
      <p>You’re signed in with a verified mobile number.</p>

      <section className="panel student-panel" aria-labelledby="student-session-title">
        <h2 id="student-session-title">Sign-in and progress</h2>
        <p><strong>Scholarship grade: Grade {grade}</strong></p>
        <p>Quiz results are saved in this browser. Use the same browser to find them again.</p>
        <SignOut />
      </section>

      <section className="panel student-panel" aria-labelledby="student-support-title">
        <h2 id="student-support-title">Help and privacy</h2>
        <ul className="student-account-links">
          <li><Link href="/support">Get help</Link></li>
          <li><Link href="/privacy">Privacy policy</Link></li>
          <li><Link href="/delete-account">Request account deletion</Link></li>
        </ul>
      </section>
    </PageContainer>
  );
}
